import { Clock3, FileText, Layers3, Trash2 } from "lucide-react";

import Card from "./ui/Card";
import Button from "./ui/Button";
import { formatDateTime, shortenId } from "../utils/formatters";

function SessionSummaryCard({ session, isHydrating, onClearSession }) {
  const hasSession = Boolean(session.session_id);

  return (
    <Card className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Session
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">Current workspace</h2>
        </div>
        {hasSession ? (
          <Button variant="ghost" className="px-3 py-2" onClick={onClearSession}>
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
        ) : null}
      </div>

      {isHydrating ? (
        <p className="text-sm text-slate-600">Restoring your active session...</p>
      ) : null}

      {!hasSession && !isHydrating ? (
        <div className="rounded-[24px] border border-slate-200 bg-parchment/70 p-5 text-sm leading-6 text-slate-600">
          Upload a PDF to start a reusable local session. You will be able to create
          multiple lossless PDF and high-fidelity editable DOCX outputs from the same
          uploaded file.
        </div>
      ) : null}

      {hasSession ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[24px] bg-parchment/80 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                  File
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {session.original_filename}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] bg-parchment/80 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
                <Layers3 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                  Total pages
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-800">
                  {session.total_pages}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] bg-parchment/80 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-white p-3 text-pine shadow-sm">
                <Clock3 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                  Expires
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDateTime(session.expires_at)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] bg-parchment/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
              Session ID
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {shortenId(session.session_id)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Temporary local storage is refreshed while you keep using the session.
            </p>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export default SessionSummaryCard;
