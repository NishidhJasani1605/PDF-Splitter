import apiClient from "./apiClient";

export async function fetchCapabilities() {
  const response = await apiClient.get("/documents/capabilities");
  return response.data;
}

export async function uploadDocument(file, onProgress) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiClient.post("/documents/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (event) => {
      if (!event.total || typeof onProgress !== "function") {
        return;
      }

      onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });

  return response.data;
}

export async function fetchSession(sessionId) {
  const response = await apiClient.get(`/documents/${sessionId}`);
  return response.data;
}

export async function splitDocument(sessionId, payload) {
  const response = await apiClient.post(`/documents/${sessionId}/split`, payload);
  return response.data;
}

export async function deleteSession(sessionId) {
  await apiClient.delete(`/documents/${sessionId}`);
}

export async function downloadGeneratedFile(downloadPath) {
  return apiClient.get(downloadPath, {
    responseType: "blob",
  });
}
