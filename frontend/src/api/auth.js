import http from "./http";

export function login(payload) {
  return http.post("/auth/login", payload);
}

export function fetchCurrentUser() {
  return http.get("/auth/me");
}

export function logout() {
  return http.post("/auth/logout");
}

export function changePassword(payload) {
  return http.put("/auth/password", payload);
}

export function updateProfile(payload) {
  return http.put("/auth/profile", payload);
}
