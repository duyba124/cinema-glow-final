import axios from "axios";

// ─── Base URL ─────────────────────────────────────────────────────────────────
// Change this to your deployed ASP.NET API base URL when deploying.
export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5025/api";

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// ─── Request interceptor: attach JWT token ────────────────────────────────────
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("cinex_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor: handle 401 globally ────────────────────────────────
apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("cinex_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default apiClient;
