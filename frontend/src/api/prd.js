import http from "./http";

export function fetchPrdModules() {
  return http.get("/prd/modules");
}

export function fetchModuleRecords(moduleKey, params = {}) {
  return http.get(`/prd/${moduleKey}/records`, { params });
}

export async function fetchAllModuleRecords(moduleKey, params = {}) {
  const pageSize = Math.max(Number(params.pageSize || 500), 1);
  const rows = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (rows.length < total) {
    const result = await fetchModuleRecords(moduleKey, { ...params, page, pageSize });
    const pageRows = Array.isArray(result?.data) ? result.data : [];
    if (!pageRows.length) break;
    rows.push(...pageRows);
    total = Number(result?.total || rows.length);
    if (pageRows.length < pageSize) break;
    page += 1;
  }

  return rows;
}

export function createModuleRecord(moduleKey, payload) {
  return http.post(`/prd/${moduleKey}/records`, payload);
}

export function updateModuleRecord(moduleKey, id, payload) {
  return http.put(`/prd/${moduleKey}/records/${id}`, payload);
}

export function deleteModuleRecord(moduleKey, id) {
  return http.delete(`/prd/${moduleKey}/records/${id}`);
}

export function moduleAction(moduleKey, id, action, payload = {}) {
  return http.patch(`/prd/${moduleKey}/records/${id}/${action}`, payload);
}

export function resetPassword(id) {
  return http.patch(`/prd/users/records/${id}/reset-password`);
}

export function fetchTemplates(moduleKey) {
  return http.get(`/prd/${moduleKey}/templates`);
}

export function createTemplate(moduleKey, payload) {
  return http.post(`/prd/${moduleKey}/templates`, payload);
}

export function updateTemplate(moduleKey, templateId, payload) {
  return http.put(`/prd/${moduleKey}/templates/${templateId}`, payload);
}

export function setDefaultTemplate(moduleKey, templateId) {
  return http.patch(`/prd/${moduleKey}/templates/${templateId}/default`);
}

export function deleteTemplate(moduleKey, templateId) {
  return http.delete(`/prd/${moduleKey}/templates/${templateId}`);
}

export function fetchWorkflow(moduleKey) {
  return http.get(`/prd/${moduleKey}/workflow`);
}

export function saveWorkflow(moduleKey, payload) {
  return http.put(`/prd/${moduleKey}/workflow`, payload);
}

export function exportModule(moduleKey, params = {}) {
  return http.get(`/prd/${moduleKey}/export`, { params, responseType: "blob" });
}

export function printModule(moduleKey, payload = {}) {
  return http.post(`/prd/${moduleKey}/print`, payload);
}

export function oneClickCheck() {
  return http.get("/prd/warehouse-operations/one-click-check");
}

export function warningScan() {
  return http.post("/prd/warehouse-operations/warning-scan");
}

export function runSpecial(moduleKey, operation, payload = {}) {
  return http.post(`/prd/${moduleKey}/operations/${operation}`, payload);
}

export function queryReport(payload) {
  return http.post("/prd/report-center/query", payload);
}

export function exportReport(payload) {
  return http.post("/prd/report-center/export", payload, { responseType: "blob" });
}

export function printReport(payload) {
  return http.post("/prd/report-center/print", payload);
}

export function previewReport(payload) {
  return http.post("/prd/report-center/preview", payload);
}

export function fetchReportLogs(params = {}) {
  return http.get("/prd/report-center/logs", { params });
}

export function fetchReportPreference(params = {}) {
  return http.get("/prd/report-center/preference", { params });
}
