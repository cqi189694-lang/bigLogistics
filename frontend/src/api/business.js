import http from "./http";

export function fetchBusinessOverview() {
  return http.get("/business/overview");
}

export function fetchCurrentStock(params = {}) {
  return http.get("/business/inventory/current", { params });
}

export function fetchWarehouseStockMaterials(params = {}) {
  return http.get("/business/inventory/materials", { params });
}

export function fetchBusinessOrders(moduleKey, params = {}) {
  return http.get(`/business/${moduleKey}`, { params });
}

export function fetchBusinessOrderDetail(moduleKey, id) {
  return http.get(`/business/${moduleKey}/${id}`);
}

export function fetchBusinessWorkflow(moduleKey) {
  return http.get(`/business/${moduleKey}/workflow`);
}

export function fetchWorkflowApprovers(params = {}) {
  return http.get("/business/workflow-approvers", { params });
}

export function saveBusinessWorkflow(moduleKey, workflow) {
  return http.put(`/business/${moduleKey}/workflow`, { workflow });
}

export function createBusinessOrder(moduleKey, payload) {
  return http.post(`/business/${moduleKey}`, payload);
}

export function updateBusinessOrder(moduleKey, id, payload) {
  return http.put(`/business/${moduleKey}/${id}`, payload);
}

export function deleteBusinessOrder(moduleKey, id) {
  return http.delete(`/business/${moduleKey}/${id}`);
}

export function submitBusinessOrder(moduleKey, id, actor = "") {
  return http.patch(`/business/${moduleKey}/${id}/submit`, { actor });
}

export function approveBusinessOrder(moduleKey, id, comment = "", actor = "") {
  return http.patch(`/business/${moduleKey}/${id}/approve`, { comment, actor });
}

export function rejectBusinessOrder(moduleKey, id, reason, actor = "") {
  return http.patch(`/business/${moduleKey}/${id}/reject`, { reason, actor });
}

export function fetchBusinessTimeline(moduleKey, id) {
  return http.get(`/business/${moduleKey}/${id}/timeline`);
}

export function exportBusinessOrders(moduleKey, params = {}) {
  return http.get(`/business/${moduleKey}/export/file`, { params, responseType: "blob" });
}

export function fetchBusinessPrintTemplates(moduleKey) {
  return http.get(`/business/${moduleKey}/print/templates`);
}

export function createBusinessPrintTemplate(moduleKey, payload) {
  return http.post(`/business/${moduleKey}/print/templates`, payload);
}

export function updateBusinessPrintTemplate(moduleKey, templateId, payload) {
  return http.put(`/business/${moduleKey}/print/templates/${templateId}`, payload);
}

export function setDefaultBusinessPrintTemplate(moduleKey, templateId) {
  return http.patch(`/business/${moduleKey}/print/templates/${templateId}/default`);
}

export function printBusinessOrders(moduleKey, payload = {}) {
  return http.post(`/business/${moduleKey}/print`, payload);
}

export function downloadBusinessTemplate(moduleKey, params = {}) {
  return http.get(`/business/${moduleKey}/template/file`, { params, responseType: "blob" });
}

export function fetchBusinessLogs() {
  return http.get("/business/logs");
}

export function fetchWarningConfigs() {
  return http.get("/business/warning-configs");
}

export function saveWarningConfig(payload) {
  return http.post("/business/warning-configs", payload);
}

export function deleteWarningConfig(id) {
  return http.delete(`/business/warning-configs/${id}`);
}

export function runWarningScan() {
  return http.post("/business/warning-scan", {});
}

export function fetchWarningRecords(params = {}) {
  return http.get("/business/warning-records", { params });
}

export function handleWarningRecord(id, payload) {
  return http.patch(`/business/warning-records/${id}/handle`, payload);
}

export function deleteWarningRecord(id) {
  return http.delete(`/business/warning-records/${id}`);
}

export function runOneClickCheck(payload) {
  return http.post("/business/one-click-check", payload);
}

export function fetchCheckReports() {
  return http.get("/business/check-reports");
}

export function runMonthlyAction(payload) {
  return http.post("/business/monthly-action", payload);
}

export function fetchMonthlyRecords() {
  return http.get("/business/monthly-records");
}

export function fetchMonthlyReportPreview(id) {
  return http.get(`/business/monthly-records/${id}/report/preview`);
}

export function downloadMonthlyReport(id) {
  return http.get(`/business/monthly-records/${id}/report`, { responseType: "blob" });
}
