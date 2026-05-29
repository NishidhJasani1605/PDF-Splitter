import { useEffect, useState, useTransition } from "react";

import {
  deleteSession as deletePdfSession,
  downloadGeneratedFile,
  fetchCapabilities,
  fetchSession,
  splitDocument,
  uploadDocument,
} from "../services/pdfApi";
import { triggerBrowserDownload } from "../utils/download";
import { validatePdfFile } from "../utils/validators";

const SESSION_STORAGE_KEY = "pdf-splitter-workspace-session";

const emptySession = {
  session_id: "",
  original_filename: "",
  total_pages: 0,
  created_at: "",
  expires_at: "",
  generated_files: [],
};

const emptyCapabilities = {
  docx_export_available: false,
  conversion_engines: [],
  export_modes: [],
  notes: [],
};

const processingProfiles = {
  pdf: {
    label: "PDF",
    description: "Generating a lossless page-range PDF from the original uploaded document.",
    stages: [
      "Validating selected page range",
      "Cloning pages with lossless PDF insertion",
      "Finalizing downloadable PDF",
    ],
  },
  docx_high_fidelity_editable: {
    label: "DOCX High Fidelity Editable",
    description:
      "Preparing a clean split PDF, converting with pdf2docx, and validating editable Word output with automatic fallback when needed.",
    stages: [
      "Preparing split PDF",
      "Running pdf2docx layout conversion",
      "Validating editable DOCX package",
      "Applying fallback engine if required",
    ],
  },
};

function persistSession(session) {
  if (!session.session_id) {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }

  sessionStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      session_id: session.session_id,
    }),
  );
}

function clearPersistedSession() {
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

function formatReadyMessage(file) {
  if (file.output_family !== "docx") {
    return `${file.filename} is ready to download.`;
  }

  if (file.fallback_used) {
    return `${file.filename} is ready to download using the LibreOffice fallback engine.`;
  }

  return `${file.filename} is ready to download using the pdf2docx primary engine.`;
}

export function usePdfWorkspace() {
  const [session, setSession] = useState(emptySession);
  const [capabilities, setCapabilities] = useState(emptyCapabilities);
  const [isHydrating, setIsHydrating] = useState(true);
  const [isCapabilitiesLoading, setIsCapabilitiesLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSplitting, setIsSplitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeDownloadId, setActiveDownloadId] = useState("");
  const [processingState, setProcessingState] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [, startTransition] = useTransition();

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      const persisted = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!persisted) {
        if (isMounted) {
          setIsHydrating(false);
        }
        return;
      }

      try {
        const parsed = JSON.parse(persisted);
        if (!parsed?.session_id) {
          clearPersistedSession();
          if (isMounted) {
            setIsHydrating(false);
          }
          return;
        }

        const restoredSession = await fetchSession(parsed.session_id);
        if (!isMounted) {
          return;
        }

        startTransition(() => {
          setSession(restoredSession);
        });
      } catch (error) {
        clearPersistedSession();
        if (isMounted && error?.status && error.status !== 404 && error.status !== 410) {
          setErrorMessage(error.message ?? "Unable to restore the last PDF session.");
        }
      } finally {
        if (isMounted) {
          setIsHydrating(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [startTransition]);

  useEffect(() => {
    let isMounted = true;

    const loadCapabilities = async () => {
      try {
        const response = await fetchCapabilities();
        if (!isMounted) {
          return;
        }
        setCapabilities(response);
      } catch (error) {
        if (isMounted) {
          setErrorMessage((current) => current || error.message || "Unable to load export capabilities.");
        }
      } finally {
        if (isMounted) {
          setIsCapabilitiesLoading(false);
        }
      }
    };

    loadCapabilities();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!processingState) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setProcessingState((current) => {
        if (!current) {
          return current;
        }

        const nextProgress = Math.min(current.progress + 6, 92);
        const nextStageIndex = Math.min(
          Math.floor((nextProgress / 100) * current.stages.length),
          current.stages.length - 1,
        );

        return {
          ...current,
          progress: nextProgress,
          stageIndex: nextStageIndex,
        };
      });
    }, 900);

    return () => {
      window.clearInterval(timer);
    };
  }, [Boolean(processingState)]);

  const uploadPdf = async (file) => {
    const validation = validatePdfFile(file);
    if (!validation.isValid) {
      setErrorMessage(validation.message);
      return;
    }

    setErrorMessage("");
    setStatusMessage("");
    setIsUploading(true);
    setUploadProgress(0);
    const previousSessionId = session.session_id;

    try {
      const uploadedSession = await uploadDocument(file, (progressValue) =>
        setUploadProgress(progressValue),
      );
      persistSession(uploadedSession);
      startTransition(() => {
        setSession(uploadedSession);
      });
      setStatusMessage(`Uploaded ${uploadedSession.original_filename}. Start creating exports.`);

      if (previousSessionId && previousSessionId !== uploadedSession.session_id) {
        deletePdfSession(previousSessionId).catch(() => {});
      }
    } catch (error) {
      setErrorMessage(error.message ?? "Unable to upload the selected PDF.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const createSplit = async (payload) => {
    if (!session.session_id) {
      setErrorMessage("Upload a PDF before generating exports.");
      return;
    }

    setErrorMessage("");
    setStatusMessage("");
    setIsSplitting(true);
    const profile = processingProfiles[payload.export_mode] ?? processingProfiles.pdf;
    setProcessingState({
      ...profile,
      progress: 12,
      stageIndex: 0,
    });

    try {
      const splitResult = await splitDocument(session.session_id, payload);
      startTransition(() => {
        setSession((current) => ({
          ...current,
          expires_at: splitResult.expires_at,
          generated_files: splitResult.generated_files,
        }));
      });
      setStatusMessage(formatReadyMessage(splitResult.generated_file));
    } catch (error) {
      if (error?.status === 410 || error?.status === 404) {
        clearPersistedSession();
        setSession(emptySession);
      }
      setErrorMessage(error.message ?? "Unable to create the requested export.");
    } finally {
      setIsSplitting(false);
      setProcessingState(null);
    }
  };

  const downloadFile = async (file) => {
    setActiveDownloadId(file.id);
    setErrorMessage("");

    try {
      const response = await downloadGeneratedFile(file.download_path);
      triggerBrowserDownload(response.data, file.filename);
    } catch (error) {
      if (error?.status === 410 || error?.status === 404) {
        clearPersistedSession();
        setSession(emptySession);
      }
      setErrorMessage(error.message ?? "Unable to download the generated file.");
    } finally {
      setActiveDownloadId("");
    }
  };

  const clearSession = async () => {
    const currentSessionId = session.session_id;
    clearPersistedSession();
    startTransition(() => {
      setSession(emptySession);
    });
    setStatusMessage("Workspace cleared. Upload a new PDF when you are ready.");
    setErrorMessage("");

    if (!currentSessionId) {
      return;
    }

    try {
      await deletePdfSession(currentSessionId);
    } catch (error) {
      if (error?.status !== 404) {
        setErrorMessage(error.message ?? "Unable to fully clear the active session.");
      }
    }
  };

  return {
    session,
    capabilities,
    activeDownloadId,
    isHydrating,
    isCapabilitiesLoading,
    isUploading,
    isSplitting,
    uploadProgress,
    processingState,
    errorMessage,
    statusMessage,
    uploadPdf,
    clearSession,
    createSplit,
    downloadFile,
    dismissError: () => setErrorMessage(""),
    dismissStatus: () => setStatusMessage(""),
  };
}
