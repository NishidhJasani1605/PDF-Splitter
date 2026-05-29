import { UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

import Card from "./ui/Card";
import ProgressBar from "./ui/ProgressBar";
import { joinClasses } from "../utils/classes";

function UploadDropzone({ onFileSelected, isUploading, uploadProgress, activeFileName }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file) => {
    if (file) {
      onFileSelected(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const [file] = event.dataTransfer.files;
    handleFile(file);
  };

  const handleChange = (event) => {
    const [file] = event.target.files;
    handleFile(file);
    event.target.value = "";
  };

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-slate-200/80 px-6 py-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Source PDF
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">Upload and keep working</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Drag a PDF into the dropzone or browse from disk. The uploaded file is stored
          temporarily so you can create multiple PDF and DOCX exports from the same session.
        </p>
      </div>

      <div className="p-6">
        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(event) => {
            if (isUploading) {
              return;
            }
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            if (isUploading) {
              event.preventDefault();
              return;
            }
            handleDrop(event);
          }}
          className={joinClasses(
            "dotted-grid flex w-full flex-col items-center justify-center gap-4 rounded-[26px] border border-dashed px-6 py-12 text-center transition",
            isDragging
              ? "border-pine bg-pine/5"
              : "border-slate-300 bg-parchment/70 hover:border-pine/50 hover:bg-pine/5",
            isUploading && "cursor-not-allowed opacity-70",
          )}
          aria-busy={isUploading}
        >
          <span className="rounded-[22px] bg-white p-4 text-pine shadow-sm">
            <UploadCloud className="h-8 w-8" />
          </span>
          <div className="space-y-2">
            <p className="text-base font-semibold text-slate-900">
              {isUploading ? "Uploading PDF..." : "Drop a PDF here or click to browse"}
            </p>
            <p className="text-sm text-slate-500">
              Accepts PDF files only. Upload once and reuse the same session.
            </p>
          </div>
          {activeFileName ? (
            <p className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Active file: {activeFileName}
            </p>
          ) : null}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleChange}
          className="hidden"
        />

        {isUploading ? (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              <span>Upload progress</span>
              <span>{uploadProgress}%</span>
            </div>
            <ProgressBar value={uploadProgress} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}

export default UploadDropzone;
