export function formatBytes(bytes = 0) {
  if (!bytes) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function formatDateTime(isoValue) {
  if (!isoValue) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoValue));
}

export function formatPageRange(startPage, endPage) {
  if (startPage === endPage) {
    return `Page ${startPage}`;
  }

  return `Pages ${startPage}-${endPage}`;
}

export function shortenId(value) {
  if (!value) {
    return "No active session";
  }

  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

export function formatExportMode(exportMode) {
  const labels = {
    pdf: "PDF",
    docx_high_fidelity_editable: "DOCX High Fidelity Editable",
  };

  return labels[exportMode] ?? exportMode ?? "Unknown export";
}

export function formatConversionStrategy(strategy) {
  const labels = {
    lossless_pdf: "Lossless split",
    high_fidelity_editable_docx_pdf2docx: "pdf2docx primary",
    high_fidelity_editable_docx_libreoffice_fallback: "LibreOffice fallback",
  };

  return labels[strategy] ?? strategy ?? "Unknown pipeline";
}

export function formatConversionEngine(engine) {
  const labels = {
    pdf2docx: "pdf2docx",
    libreoffice: "LibreOffice",
  };

  return labels[engine] ?? engine ?? "Not applicable";
}
