import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";

const http = axios.create({
  baseURL,
  timeout: 10000,
});

http.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && body.code === 0) return body.data;
    return Promise.reject(new Error(body?.message || "Request failed"));
  },
  (error) => {
    const message =
      error?.response?.data?.message || error?.message || "Network error";
    return Promise.reject(new Error(message));
  }
);

export default http;

