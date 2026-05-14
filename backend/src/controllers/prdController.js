import * as prdService from "../services/prdService.js";
import { success } from "../utils/response.js";

function csvCell(value) {
  if (value === undefined || value === null) return "";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function csvColumns(rows, columns = []) {
  const normalizedColumns = columns
    .filter((column) => column?.key && column.key !== "actions")
    .map((column) => ({ key: column.key, label: column.title || column.label || column.key }));
  if (normalizedColumns.length) return normalizedColumns;
  const hiddenKeys = new Set(["raw", "deleteFlag"]);
  return Array.from(
    rows.reduce((set, row) => {
      Object.keys(row || {}).forEach((key) => {
        if (!hiddenKeys.has(key)) set.add(key);
      });
      return set;
    }, new Set())
  ).map((key) => ({ key, label: key }));
}

function parseCsvColumns(value) {
  if (!value) return [];
  try {
    const columns = JSON.parse(value);
    return Array.isArray(columns) ? columns : [];
  } catch {
    return [];
  }
}

function buildCsv(rows, columns = []) {
  const exportColumns = csvColumns(rows, columns);
  return [
    exportColumns.map((column) => csvCell(column.label)).join(","),
    ...rows.map((row) => exportColumns.map((column) => csvCell(row[column.key])).join(",")),
  ].join("\r\n");
}

function csvFileName(moduleKey) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "");
  return `${moduleKey}-${stamp}.csv`;
}

function sendAttachment(res, file) {
  res.setHeader("Content-Type", file.contentType || "application/octet-stream");
  res.setHeader("Content-Length", Buffer.byteLength(file.content));
  res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${encodeURIComponent(file.fileName)}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`
  );
  res.send(file.content);
}

function assertReportDefaultTemplateAdmin(req) {
  if (req.params.moduleKey !== "report-center") return;
  const isSuperAdmin = Boolean(req.currentUser?.roles?.some((role) => Number(role.id) === 1));
  if (!isSuperAdmin) {
    const error = new Error("仅超级管理员可设置报表中心默认模板");
    error.status = 403;
    throw error;
  }
}

export function getModules(req, res) {
  res.json(success(prdService.getModuleCatalog()));
}

export async function listRecords(req, res, next) {
  try {
    const data = await prdService.listRecords(req.params.moduleKey, req.query);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function getRecord(req, res, next) {
  try {
    const data = await prdService.getRecord(req.params.moduleKey, req.params.id);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function createRecord(req, res, next) {
  try {
    const data = await prdService.createRecord(req.params.moduleKey, req.body);
    res.status(201).json(success(data, "created"));
  } catch (error) {
    next(error);
  }
}

export async function updateRecord(req, res, next) {
  try {
    const data = await prdService.updateRecord(req.params.moduleKey, req.params.id, req.body);
    res.json(success(data, "updated"));
  } catch (error) {
    next(error);
  }
}

export async function deleteRecord(req, res, next) {
  try {
    const data = await prdService.removeRecord(req.params.moduleKey, req.params.id);
    res.json(success(data, "deleted"));
  } catch (error) {
    next(error);
  }
}

export async function enableRecord(req, res, next) {
  try {
    const data = await prdService.setEnabled(req.params.moduleKey, req.params.id, true);
    res.json(success(data, "enabled"));
  } catch (error) {
    next(error);
  }
}

export async function disableRecord(req, res, next) {
  try {
    const data = await prdService.setEnabled(req.params.moduleKey, req.params.id, false);
    res.json(success(data, "disabled"));
  } catch (error) {
    next(error);
  }
}

export async function submitRecord(req, res, next) {
  try {
    const data = await prdService.submitForApproval(req.params.moduleKey, req.params.id);
    res.json(success(data, "submitted"));
  } catch (error) {
    next(error);
  }
}

export async function approveRecord(req, res, next) {
  try {
    const data = await prdService.approveRecord(req.params.moduleKey, req.params.id, req.body.comment || "");
    res.json(success(data, "approved"));
  } catch (error) {
    next(error);
  }
}

export async function rejectRecord(req, res, next) {
  try {
    const data = await prdService.rejectRecord(req.params.moduleKey, req.params.id, req.body.comment || "");
    res.json(success(data, "rejected"));
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const data = await prdService.resetUserPassword(req.params.id);
    res.json(success(data, "password reset"));
  } catch (error) {
    next(error);
  }
}

export async function exportData(req, res, next) {
  try {
    const data = await prdService.exportModuleData(req.params.moduleKey, req.query);
    if (String(req.query.format || "").toLowerCase() === "csv") {
      const fileName = csvFileName(req.params.moduleKey);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`);
      res.send(`\uFEFF${buildCsv(data.rows || [], parseCsvColumns(req.query.columns))}`);
      return;
    }
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function printData(req, res, next) {
  try {
    const data = await prdService.printModuleData(req.params.moduleKey, req.body);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function listTemplates(req, res, next) {
  try {
    const data = await prdService.listTemplates(req.params.moduleKey);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function createTemplate(req, res, next) {
  try {
    const data = await prdService.createTemplate(req.params.moduleKey, req.body);
    res.status(201).json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function updateTemplate(req, res, next) {
  try {
    const data = await prdService.updateTemplate(req.params.moduleKey, req.params.templateId, req.body);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function deleteTemplate(req, res, next) {
  try {
    const data = await prdService.deleteTemplate(req.params.moduleKey, req.params.templateId);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function setDefaultTemplate(req, res, next) {
  try {
    assertReportDefaultTemplateAdmin(req);
    const data = await prdService.setDefaultTemplate(req.params.moduleKey, req.params.templateId);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function getWorkflow(req, res, next) {
  try {
    const data = await prdService.getWorkflow(req.params.moduleKey);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function setWorkflow(req, res, next) {
  try {
    const data = await prdService.setWorkflow(req.params.moduleKey, req.body);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function reportQuery(req, res, next) {
  try {
    const data = await prdService.queryReport({ ...req.body, ipAddress: req.ip, currentUser: req.currentUser });
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function reportExport(req, res, next) {
  try {
    const data = await prdService.exportReport({ ...req.body, ipAddress: req.ip, currentUser: req.currentUser });
    sendAttachment(res, data);
  } catch (error) {
    next(error);
  }
}

export async function reportPrint(req, res, next) {
  try {
    const data = await prdService.printReport({ ...req.body, ipAddress: req.ip, currentUser: req.currentUser });
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function reportPreview(req, res, next) {
  try {
    const data = await prdService.previewReport({ ...req.body, currentUser: req.currentUser });
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function reportLogs(req, res, next) {
  try {
    const data = await prdService.getReportLogs(req.query);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function reportPreference(req, res, next) {
  try {
    const data = await prdService.getReportPreference(req.currentUser?.id, req.query.reportType);
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function oneClickCheck(req, res, next) {
  try {
    const data = await prdService.warehouseOneClickCheck();
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function stockWarningScan(req, res, next) {
  try {
    const data = await prdService.stockWarningScan();
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}

export async function specialOperation(req, res, next) {
  try {
    const data = await prdService.runSpecialOperation(
      req.params.moduleKey,
      req.params.operation,
      req.body
    );
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}
