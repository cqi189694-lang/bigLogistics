import http from "./http";

export function previewUnifiedPrint(payload = {}) {
  return http.post("/print/preview", payload);
}

export function logUnifiedPrint(payload = {}) {
  return http.post("/print/log", payload);
}
