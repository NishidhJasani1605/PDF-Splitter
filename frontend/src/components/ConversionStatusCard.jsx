import {
  Cpu,
  FileSearch,
  LoaderCircle,
  ShieldCheck,
  Wrench,
} from "lucide-react";

import Card from "./ui/Card";
import ProgressBar from "./ui/ProgressBar";

function ConversionStatusCard({ processingState, capabilities, isCapabilitiesLoading }) {
  if (processingState) {
    return (
      <Card className="space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Conversion status
          </p>
          <div className="flex items-start gap-3">
            <span className="rounded-2xl bg-pine/10 p-3 text-pine">
              <LoaderCircle className="h-5 w-5 animate-spin" />
            </span>
            <div>
              <h2 className="text-2xl font-semibold text-ink">
                Processing {processingState.label}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {processingState.description}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] border border-pine/15 bg-parchment/80 p-4">
          <div className="flex items-center justify-between gap-4 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            <span>{processingState.stages[processingState.stageIndex]}</span>
            <span>{processingState.progress}%</span>
          </div>
          <div className="mt-3">
            <ProgressBar value={processingState.progress} />
          </div>
        </div>
      </Card>
    );
  }

  const engineMap = new Map(
    (capabilities.conversion_engines ?? []).map((item) => [item.engine, item]),
  );
  const primaryEngine = engineMap.get("pdf2docx");
  const fallbackEngine = engineMap.get("libreoffice");

  return (
    <Card className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Conversion engines
        </p>
        <h2 className="text-2xl font-semibold text-ink">Editable fidelity pipeline</h2>
        <p className="text-sm leading-6 text-slate-600">
          PDF exports stay lossless. DOCX High Fidelity Editable runs through pdf2docx
          first, validates the output, and can retry with LibreOffice for difficult PDFs.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[24px] bg-parchment/80 p-4">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
              <FileSearch className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                PDF split
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Lossless</p>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-parchment/80 p-4">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
              <Cpu className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                Primary DOCX
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {isCapabilitiesLoading
                  ? "Checking..."
                  : primaryEngine?.available
                    ? "pdf2docx ready"
                    : "Unavailable"}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-parchment/80 p-4">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
              <Wrench className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                Fallback
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {isCapabilitiesLoading
                  ? "Checking..."
                  : fallbackEngine?.available
                    ? "LibreOffice ready"
                    : "Not ready"}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-parchment/80 p-4">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                DOCX mode
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {isCapabilitiesLoading
                  ? "Checking..."
                  : capabilities.docx_export_available
                    ? "Available"
                    : "Unavailable"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {capabilities.notes?.length ? (
        <div className="rounded-[24px] border border-amber-200/70 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900">
          {capabilities.notes.join(" ")}
        </div>
      ) : null}
    </Card>
  );
}

export default ConversionStatusCard;
