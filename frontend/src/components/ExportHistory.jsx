import { Clock3, Download, FileOutput, FileText, Inbox } from "lucide-react";

import Card from "./ui/Card";
import Button from "./ui/Button";
import {
  formatBytes,
  formatConversionEngine,
  formatConversionStrategy,
  formatDateTime,
  formatExportMode,
  formatPageRange,
} from "../utils/formatters";

function ExportHistory({ generatedFiles, activeDownloadId, onDownload }) {
  return (
    <Card className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Session output
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-ink">Generated files</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Every export created in this active session stays available here until the
              temporary workspace expires or you clear it.
            </p>
          </div>
          <p className="text-sm font-semibold text-slate-500">
            {generatedFiles.length} file{generatedFiles.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {generatedFiles.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300 bg-parchment/70 px-6 py-10 text-center">
          <span className="mx-auto inline-flex rounded-[22px] bg-white p-4 text-pine shadow-sm">
            <Inbox className="h-8 w-8" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">No exports yet</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Create your first page-range split and it will appear here with one-click
            download access.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {generatedFiles.map((file) => {
            const isDocx = file.output_family === "docx";

            return (
              <article
                key={file.id}
                className="rounded-[24px] border border-slate-200 bg-white/90 p-4 transition hover:border-pine/30 hover:shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="rounded-2xl bg-parchment p-3 text-pine">
                      {isDocx ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <FileOutput className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{file.filename}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                          {formatExportMode(file.export_mode)}
                        </span>
                        <span className="rounded-full bg-mist/70 px-3 py-1 text-pine">
                          {formatConversionStrategy(file.conversion_strategy)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                          {formatConversionEngine(file.conversion_engine)}
                        </span>
                        {file.fallback_used ? (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                            Fallback used
                          </span>
                        ) : null}
                        <span>{formatPageRange(file.start_page, file.end_page)}</span>
                        <span>{formatBytes(file.size_bytes)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                      <Clock3 className="h-4 w-4" />
                      {formatDateTime(file.created_at)}
                    </div>
                    <Button
                      loading={activeDownloadId === file.id}
                      onClick={() => onDownload(file)}
                      className="min-w-[148px]"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default ExportHistory;
