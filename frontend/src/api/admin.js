import http from "./http";

export function fetchAdminOverview() {
  return http.get("/admin/overview");
}

export function fetchAdminUsers(params = {}) {
  return http.get("/admin/users", { params });
}

export function createAdminUser(payload) {
  return http.post("/admin/users", payload);
}

export function updateAdminUser(id, payload) {
  return http.put(`/admin/users/${id}`, payload);
}

export function setAdminUserStatus(id, status) {
  return http.patch(`/admin/users/${id}/status`, { status });
}

export function batchSetAdminUserStatus(ids, status) {
  return http.patch("/admin/users/batch/status", { ids, status });
}

export function resetAdminUserPassword(id) {
  return http.patch(`/admin/users/${id}/reset-password`, {});
}

export function batchResetAdminUserPassword(ids) {
  return http.patch("/admin/users/batch/reset-password", { ids });
}

export function deleteAdminUser(id) {
  return http.delete(`/admin/users/${id}`);
}

export function fetchOrganizations(params = {}) {
  return http.get("/admin/organizations", { params });
}

export function fetchOrganizationTree() {
  return http.get("/admin/organizations/tree");
}

export function createOrganization(payload) {
  return http.post("/admin/organizations", payload);
}

export function updateOrganization(id, payload) {
  return http.put(`/admin/organizations/${id}`, payload);
}

export function deleteOrganization(id) {
  return http.delete(`/admin/organizations/${id}`);
}

export function fetchRoles(params = {}) {
  return http.get("/admin/roles", { params });
}

export function createRole(payload) {
  return http.post("/admin/roles", payload);
}

export function updateRole(id, payload) {
  return http.put(`/admin/roles/${id}`, payload);
}

export function deleteRole(id) {
  return http.delete(`/admin/roles/${id}`);
}

export function fetchPermissions(params = {}) {
  return http.get("/admin/permissions", { params });
}

export function createPermission(payload) {
  return http.post("/admin/permissions", payload);
}

export function updatePermission(id, payload) {
  return http.put(`/admin/permissions/${id}`, payload);
}

export function deletePermission(id) {
  return http.delete(`/admin/permissions/${id}`);
}

export function fetchAdminLogs(params = {}) {
  return http.get("/admin/logs", { params });
}

