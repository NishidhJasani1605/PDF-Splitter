import {
  FileStack,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import ConversionStatusCard from "./components/ConversionStatusCard";
import ExportHistory from "./components/ExportHistory";
import SessionSummaryCard from "./components/SessionSummaryCard";
import SplitForm from "./components/SplitForm";
import StatusBanner from "./components/StatusBanner";
import UploadDropzone from "./components/UploadDropzone";
import Card from "./components/ui/Card";
import { usePdfWorkspace } from "./hooks/usePdfWorkspace";

const workflowStats = [
  {
    label: "Upload once",
    value: "Persistent session",
    icon: FileStack,
  },
  {
    label: "PDF fidelity",
    value: "Lossless split export",
    icon: ShieldCheck,
  },
  {
    label: "DOCX output",
    value: "Editable fidelity first",
    icon: Sparkles,
  },
];

function App() {
  const {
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
    dismissError,
    dismissStatus,
  } = usePdfWorkspace();

  const hasSession = Boolean(session.session_id);

  return (
    <div className="page-shell min-h-screen px-4 py-6 text-ink sm:px-6 lg:px-8">
      <main className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="glass-card overflow-hidden bg-hero-glow p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.5fr,1fr] lg:items-end">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full border border-pine/15 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-pine">
                Local-first PDF workspace
              </span>
              <div className="space-y-3">
                <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                  Split PDFs losslessly and convert them into editable Word documents with layout-aware fidelity.
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-slate-700 sm:text-base">
                  Upload once, keep the session alive, and generate either visually identical
                  PDF splits or high-fidelity editable DOCX exports without re-uploading the
                  original file.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {workflowStats.map(({ icon: Icon, label, value }) => (
                <Card
                  key={label}
                  className="rounded-3xl border border-white/60 bg-white/60 p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="rounded-2xl bg-pine/10 p-3 text-pine">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">{value}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <div className="space-y-3">
          {errorMessage ? (
            <StatusBanner tone="error" message={errorMessage} onDismiss={dismissError} />
          ) : null}
          {statusMessage ? (
            <StatusBanner
              tone="success"
              message={statusMessage}
              onDismiss={dismissStatus}
            />
          ) : null}
        </div>

        <section className="grid gap-6 xl:grid-cols-[1.05fr,1.35fr]">
          <div className="space-y-6">
            <UploadDropzone
              onFileSelected={uploadPdf}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              activeFileName={session.original_filename}
            />

            <SessionSummaryCard
              session={session}
              isHydrating={isHydrating}
              onClearSession={clearSession}
            />
          </div>

          <div className="space-y-6">
            <SplitForm
              totalPages={session.total_pages}
              disabled={!hasSession || isUploading || isHydrating}
              isSplitting={isSplitting}
              capabilities={capabilities}
              isCapabilitiesLoading={isCapabilitiesLoading}
              onSubmit={createSplit}
            />

            <ConversionStatusCard
              processingState={processingState}
              capabilities={capabilities}
              isCapabilitiesLoading={isCapabilitiesLoading}
            />

            <ExportHistory
              generatedFiles={session.generated_files}
              activeDownloadId={activeDownloadId}
              onDownload={downloadFile}
            />
          </div>
        </section>

        <Card className="flex flex-col gap-3 rounded-[28px] bg-pine px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">
              Workflow
            </p>
            <h2 className="mt-1 text-xl font-semibold">Need a clean reset?</h2>
            <p className="mt-1 text-sm text-white/75">
              Clear the current session to remove temporary files and start with a new PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={clearSession}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold transition hover:bg-white/20"
          >
            <RefreshCcw className="h-4 w-4" />
            Reset workspace
          </button>
        </Card>
      </main>
    </div>
  );
}

export default App;
