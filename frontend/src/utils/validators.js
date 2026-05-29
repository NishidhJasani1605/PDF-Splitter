export function validatePdfFile(file) {
  if (!file) {
    return { isValid: false, message: "Please choose a PDF file to upload." };
  }

  const isPdfMime =
    !file.type ||
    ["application/pdf", "application/x-pdf", "application/octet-stream"].includes(
      file.type,
    );
  const hasPdfExtension = file.name?.toLowerCase().endsWith(".pdf");

  if (!isPdfMime || !hasPdfExtension) {
    return { isValid: false, message: "Only PDF files are supported." };
  }

  return { isValid: true, message: "" };
}

export function validatePageRange(startPage, endPage, totalPages) {
  if (!Number.isInteger(startPage) || !Number.isInteger(endPage)) {
    return { isValid: false, message: "Page values must be whole numbers." };
  }

  if (startPage < 1 || endPage < 1) {
    return { isValid: false, message: "Page numbers must start at 1." };
  }

  if (!totalPages) {
    return { isValid: false, message: "Upload a PDF before splitting pages." };
  }

  if (endPage < startPage) {
    return {
      isValid: false,
      message: "End page must be greater than or equal to the start page.",
    };
  }

  if (startPage > totalPages || endPage > totalPages) {
    return {
      isValid: false,
      message: `Selected page range must stay within 1 and ${totalPages}.`,
    };
  }

  return { isValid: true, message: "" };
}
