import { FileOutput, FileText, Scissors } from "lucide-react";
import { useEffect, useState } from "react";

import Card from "./ui/Card";
import Button from "./ui/Button";
import { formatExportMode } from "../utils/formatters";
import { validatePageRange } from "../utils/validators";

const initialForm = {
  startPage: "1",
  endPage: "1",
  exportMode: "pdf",
};

const fallbackModes = [
  {
    export_mode: "pdf",
    label: "PDF",
    description: "Lossless split PDF with the exact original page appearance preserved.",
    icon: FileOutput,
    available: true,
  },
  {
    export_mode: "docx_high_fidelity_editable",
    label: "DOCX High Fidelity Editable",
    description:
      "Editable Word output that prioritizes preserving tables, images, spacing, alignment, and document structure as closely as open-source tools allow.",
    icon: FileText,
    available: true,
    requirement: "pdf2docx primary engine",
  },
];

function SplitForm({
  totalPages,
  disabled,
  isSplitting,
  capabilities,
  isCapabilitiesLoading,
  onSubmit,
}) {
  const [formValues, setFormValues] = useState(initialForm);
  const [validationMessage, setValidationMessage] = useState("");
  const isFormDisabled = disabled || isSplitting;
  const capabilityMap = new Map(
    (capabilities.export_modes ?? []).map((item) => [item.export_mode, item]),
  );
  const formatOptions = fallbackModes.map((item) => {
    const capability = capabilityMap.get(item.export_mode);
    return {
      ...item,
      ...capability,
      icon: item.icon,
    };
  });
  const selectedOption =
    formatOptions.find((item) => item.export_mode === formValues.exportMode) ?? formatOptions[0];
  const selectedUnavailable = selectedOption?.available === false;

  useEffect(() => {
    if (!totalPages) {
      setFormValues(initialForm);
      setValidationMessage("");
      return;
    }

    setFormValues((current) => ({
      ...current,
      startPage: "1",
      endPage: String(totalPages),
    }));
  }, [totalPages]);

  useEffect(() => {
    if (!selectedUnavailable) {
      return;
    }

    const nextAvailable = formatOptions.find((item) => item.available !== false);
    if (!nextAvailable) {
      return;
    }

    setFormValues((current) => ({ ...current, exportMode: nextAvailable.export_mode }));
  }, [formatOptions, selectedUnavailable]);

  const handleChange = (field) => (event) => {
    setFormValues((current) => ({ ...current, [field]: event.target.value }));
    setValidationMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const startPage = Number(formValues.startPage);
    const endPage = Number(formValues.endPage);
    const validation = validatePageRange(startPage, endPage, totalPages);
    if (!validation.isValid) {
      setValidationMessage(validation.message);
      return;
    }

    await onSubmit({
      start_page: startPage,
      end_page: endPage,
      export_mode: formValues.exportMode,
    });
  };

  return (
    <Card className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Split settings
        </p>
        <h2 className="text-2xl font-semibold text-ink">Create a new export</h2>
        <p className="text-sm leading-6 text-slate-600">
          Choose a page range and export mode. You can reuse the same uploaded PDF as many
          times as needed while the session stays active.
        </p>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Start page</span>
            <input
              type="number"
              min="1"
              max={totalPages || undefined}
              value={formValues.startPage}
              onChange={handleChange("startPage")}
              disabled={isFormDisabled}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-inset outline-none transition focus:border-pine focus:ring-2 focus:ring-pine/15 disabled:bg-slate-100"
            />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">End page</span>
            <input
              type="number"
              min="1"
              max={totalPages || undefined}
              value={formValues.endPage}
              onChange={handleChange("endPage")}
              disabled={isFormDisabled}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-inset outline-none transition focus:border-pine focus:ring-2 focus:ring-pine/15 disabled:bg-slate-100"
            />
          </label>
        </div>

        <div className="grid gap-3">
          {formatOptions.map(
            ({ export_mode: value, label, description, icon: Icon, available, requirement }) => {
              const isActive = formValues.exportMode === value;

              return (
                <button
                  key={value}
                  type="button"
                  disabled={isFormDisabled || available === false}
                  onClick={() =>
                    setFormValues((current) => ({ ...current, exportMode: value }))
                  }
                  className={`rounded-[24px] border p-4 text-left transition ${
                    isActive
                      ? "border-pine bg-pine/5 shadow-sm"
                      : "border-slate-200 bg-white hover:border-pine/40 hover:bg-pine/5"
                  } disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`rounded-2xl p-3 ${
                        isActive ? "bg-pine text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{label}</p>
                        {available === false ? (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-900">
                            {requirement ?? "Unavailable"}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
                    </div>
                  </div>
                </button>
              );
            },
          )}
        </div>

        <div className="rounded-[24px] bg-parchment/75 p-4 text-sm text-slate-600">
          <p className="font-semibold text-slate-900">
            {formatExportMode(selectedOption?.export_mode)}
          </p>
          <p className="mt-2 leading-6">
            {selectedOption?.export_mode === "pdf"
              ? "Uses direct PyMuPDF insert_pdf page cloning so the exported PDF keeps the original page geometry, fonts, images, and layout."
              : "Builds a temporary split PDF, converts it with pdf2docx, validates the editable DOCX package, and automatically retries with LibreOffice when the primary engine cannot finish the job."}
          </p>
          {!isCapabilitiesLoading && selectedOption?.available === false ? (
            <p className="mt-2 text-amber-900">
              This mode is currently unavailable because the required conversion engine is not ready.
            </p>
          ) : null}
        </div>

        <div className="rounded-[24px] bg-parchment/75 p-4 text-sm text-slate-600">
          <p className="font-semibold text-slate-900">Expectation setting</p>
          <p className="mt-2 leading-6">
            DOCX High Fidelity Editable aims to preserve layout and keep the file fully
            editable in Word, but 100 percent perfect editable fidelity is not technically
            possible for every PDF.
          </p>
        </div>

        <div className="rounded-[24px] bg-parchment/75 p-4 text-sm text-slate-600">
          {totalPages ? (
            <p>
              This PDF currently has{" "}
              <span className="font-semibold text-slate-900">{totalPages}</span> pages. Page
              ranges must stay within this boundary.
            </p>
          ) : (
            <p>Upload a PDF first to unlock splitting and export controls.</p>
          )}
        </div>

        {validationMessage ? (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {validationMessage}
          </p>
        ) : null}

        <Button
          type="submit"
          loading={isSplitting}
          disabled={isFormDisabled || selectedUnavailable}
          className="w-full sm:w-auto"
        >
          <Scissors className="h-4 w-4" />
          Create {selectedOption?.label ?? "export"}
        </Button>
      </form>
    </Card>
  );
}

export default SplitForm;
