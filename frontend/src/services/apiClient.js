import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1",
  timeout: 600000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const enrichedError = new Error(
      error.response?.data?.message ?? error.message ?? "Request failed.",
    );
    enrichedError.status = error.response?.status;
    enrichedError.details = error.response?.data?.details;
    return Promise.reject(enrichedError);
  },
);

export default apiClient;
