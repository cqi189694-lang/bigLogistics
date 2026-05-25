import { moduleKeySet, prdModules } from "../config/prdModules.js";
import * as XLSX from "xlsx";
import { HttpError } from "../utils/httpError.js";
import { nextId, readDb, writeDb } from "../repositories/prdRepository.js";
import { readBusinessDb } from "../repositories/businessRepository.js";
import {
  createDirectModuleRecord,
  createDirectModuleTemplate,
  getDirectModuleRecord,
  getDirectReportPreference,
  hasDirectModule,
  listDirectModuleRecords,
  listDirectModuleTemplates,
  listDirectReportLogs,
  removeDirectModuleRecord,
  resetDirectUserPassword,
  saveDirectReportLog,
  saveDirectReportPreference,
  setDirectModuleBizStatus,
  setDirectModuleDefaultTemplate,
  setDirectModuleEnabled,
  updateDirectModuleRecord,
  updateDirectModuleTemplate,
} from "./prdDirectService.js";
import { getWorkflow as getPersistedWorkflow, saveWorkflow as savePersistedWorkflow } from "./workflowService.js";

function nowISO() {
  return new Date().toISOString();
}

function padDatePart(value) {
  return String(value).padStart(2, "0");
}

function formatExportDateTime(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())} ${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}:${padDatePart(date.getSeconds())}`;
}

function formatReportDateValue(value) {
  const text = String(value || "").trim();
  if (!text) return "-";
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text.replace("T", " ").replace(/Z$/i, "");
  return formatExportDateTime(date);
}

const CURRENCY_SYMBOL = "\u00a5";

function isReportCurrencyField(field) {
  return /(amount|price)$/i.test(String(field || ""));
}

function formatReportCurrency(value) {
  const normalized = String(value ?? "").replace(/[￥\u00a5,\s]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? `${CURRENCY_SYMBOL}${amount.toFixed(2)}` : "-";
}

const REPORT_EXPORT_LIMIT = 100000;
const reportExportRateBuckets = new Map();
const INVENTORY_COMPLETED_STATUSES = new Set(["approved", "completed", "success", "closed", "已审核", "已完成", "已关闭"]);
const REPORT_TYPE_LABELS = {
  "finance-psi": "进销存月报",
  "finance-stockin": "入库汇总月报",
  "finance-stockout": "出库汇总月报",
  "finance-temporary": "暂估统计报表",
  "finance-invoice": "发票统计报表",
  "inventory-current": "库存现存量",
  "inventory-ledger": "库存台账",
  "inventory-flow": "出入库流水",
  "inventory-detail": "出入库明细",
  "inventory-purchase-ledger": "采购订单台账",
};

function normalizeExportFormat(format) {
  return String(format || "").trim().toLowerCase() === "pdf" ? "pdf" : "excel";
}

function exportTimestamp() {
  return nowISO().replace(/[-:.TZ]/g, "").slice(0, 14);
}

function safeFileNamePart(value) {
  return String(value || "")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, "")
    || "报表";
}

function round2(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

function reportExportFileName(data, format) {
  const filters = data.filters || {};
  const startDate = filters.startDate || "全部";
  const endDate = filters.endDate || "全部";
  const ext = format === "pdf" ? "pdf" : "xlsx";
  return `${safeFileNamePart(reportPrintTitle(data.reportType))}_${startDate}_${endDate}_${exportTimestamp()}.${ext}`;
}

function assertReportExportAllowed(operator) {
  const key = String(operator || "anonymous");
  const now = Date.now();
  const recent = (reportExportRateBuckets.get(key) || []).filter((item) => now - item < 60000);
  if (recent.length >= 3) {
    throw new HttpError(429, "同一用户每分钟最多导出 3 次，请稍后再试");
  }
  recent.push(now);
  reportExportRateBuckets.set(key, recent);
}

function reportUserId(payload = {}) {
  return payload.currentUser?.id || payload.userId || "default";
}

function reportOperator(payload = {}) {
  return payload.currentUser?.username || payload.operator || payload.userId || "admin";
}

const REPORT_ROW_KEY_FIELDS = [
  "id",
  "orderNo",
  "warehouseCode",
  "warehouseName",
  "materialCode",
  "code",
  "materialName",
  "name",
  "month",
  "inventoryCode",
  "category",
  "materialCategory",
  "operateTime",
  "operateDate",
  "changeType",
  "changeQuantity",
  "changeAmount",
  "relatedOrderType",
  "relatedOrderNo",
  "relatedOrderId",
  "source",
  "orderType",
  "quantity",
  "unitPrice",
  "amount",
  "totalQuantity",
  "totalAmount",
  "pendingPurchaseAmount",
  "pendingStockInAmount",
  "purchaseDept",
  "purchaseUser",
  "supplierCode",
  "arrivalDeadline",
  "status",
  "asOfDate",
  "specification",
  "unit",
  "stockQty",
  "stockAmount",
  "minQty",
  "maxQty",
  "inventoryStatus",
];

function reportExportRowKey(row = {}, index = 0, reportType = "") {
  const parts = REPORT_ROW_KEY_FIELDS
    .filter((key) => row[key] !== undefined && row[key] !== null && row[key] !== "")
    .map((key) => `${key}=${String(row[key])}`);
  return parts.length ? parts.join("::") : `${reportType}-${index}`;
}

function applyReportTableKeyword(rows, keyword) {
  const needle = String(keyword || "").trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter((item) => JSON.stringify(item).toLowerCase().includes(needle));
}

function resolveReportExportRows(data, payload = {}) {
  const filteredRows = applyReportTableKeyword(data.rows || [], payload.tableKeyword);
  const scope = String(payload.scope || "all");
  if (["current", "currentPage"].includes(scope)) {
    const rowKeys = Array.isArray(payload.rowKeys)
      ? payload.rowKeys.map((item) => String(item))
      : String(payload.rowKeys || "").split(",").map((item) => item.trim()).filter(Boolean);
    if (rowKeys.length) {
      const rowsByKey = new Map();
      filteredRows.forEach((row, index) => {
        const key = reportExportRowKey(row, index, data.reportType);
        rowsByKey.set(key, [...(rowsByKey.get(key) || []), row]);
      });
      return rowKeys
        .map((key) => {
          const bucket = rowsByKey.get(key);
          return bucket?.shift();
        })
        .filter(Boolean);
    }
    const page = Math.max(Number(payload.page || 1), 1);
    const pageSize = Math.max(Number(payload.pageSize || 20), 1);
    return filteredRows.slice((page - 1) * pageSize, page * pageSize);
  }
  return filteredRows;
}

function formatReportExportCell(value, key = "") {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "number") return Number.isFinite(value) ? Number(value.toFixed(2)) : "";
  return previewValueLabel(key, value);
}

function buildReportSummaryRow(rows, columns) {
  const summary = {};
  let hasNumericValue = false;
  for (const column of columns) {
    const total = rows.reduce((sum, row) => {
      const value = Number(row[column.key]);
      return Number.isFinite(value) ? sum + value : sum;
    }, 0);
    if (rows.some((row) => Number.isFinite(Number(row[column.key])))) {
      summary[column.key] = Number(total.toFixed(2));
      hasNumericValue = true;
    } else {
      summary[column.key] = "";
    }
  }
  if (!hasNumericValue) return null;
  if (columns[0]) summary[columns[0].key] = "合计";
  return summary;
}

function buildReportRowsWithSummary(data, rows) {
  const columns = data.columns || [];
  const summaryRow = buildReportSummaryRow(rows, columns);
  return summaryRow ? [...rows, summaryRow] : rows;
}

function buildReportXlsxBuffer(data, rows) {
  const columns = data.columns || [];
  const generatedAt = formatExportDateTime();
  const exportRows = buildReportRowsWithSummary(data, rows);
  const headerRows = [
    [reportPrintTitle(data.reportType)],
    [`统计范围：${data.filters?.startDate || "-"} 至 ${data.filters?.endDate || "-"}；生成时间：${generatedAt}`],
    columns.map((column) => column.label || column.key),
  ];
  const bodyRows = exportRows.map((row) =>
    columns.map((column) => formatReportExportCell(row[column.key], column.key))
  );
  const sheet = XLSX.utils.aoa_to_sheet([...headerRows, ...bodyRows]);
  if (columns.length > 1) {
    sheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: columns.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: columns.length - 1 } },
    ];
  }
  sheet["!cols"] = columns.map((column) => ({
    wch: Math.max(12, String(column.label || column.key).length * 2),
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "报表数据");
  return XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
}

function toUtf16BeHex(value) {
  const source = Buffer.from(String(value ?? ""), "utf16le");
  const target = Buffer.alloc(source.length);
  for (let index = 0; index < source.length; index += 2) {
    target[index] = source[index + 1];
    target[index + 1] = source[index];
  }
  return target.toString("hex").toUpperCase();
}

function wrapPdfLine(value, maxUnits = 82) {
  const chunks = [];
  let current = "";
  let units = 0;
  for (const char of String(value ?? "")) {
    const charUnits = char.charCodeAt(0) > 255 ? 2 : 1;
    if (units + charUnits > maxUnits && current) {
      chunks.push(current);
      current = "";
      units = 0;
    }
    current += char;
    units += charUnits;
  }
  if (current || chunks.length === 0) chunks.push(current);
  return chunks;
}

function buildReportPdfBuffer(data, rows) {
  const columns = data.columns || [];
  const generatedAt = formatExportDateTime();
  const exportRows = buildReportRowsWithSummary(data, rows);
  const lines = [
    reportPrintTitle(data.reportType),
    `统计范围：${data.filters?.startDate || "-"} 至 ${data.filters?.endDate || "-"}；生成时间：${generatedAt}`,
    columns.map((column) => column.label || column.key).join(" | "),
    ...exportRows.map((row) =>
      columns.map((column) => formatReportExportCell(row[column.key], column.key)).join(" | ")
    ),
  ];

  const pages = [[]];
  for (const line of lines.flatMap((item) => wrapPdfLine(item))) {
    if (pages[pages.length - 1].length >= 48) pages.push([]);
    pages[pages.length - 1].push(line);
  }

  const objects = [];
  const addObject = (content = "") => {
    objects.push(content);
    return objects.length;
  };
  const catalogId = addObject();
  const pagesId = addObject();
  const descriptorId = addObject("<< /Type /FontDescriptor /FontName /STSong-Light /Flags 4 /FontBBox [0 -120 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 80 >>");
  const cidFontId = addObject(`<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> /FontDescriptor ${descriptorId} 0 R >>`);
  const fontId = addObject(`<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [${cidFontId} 0 R] >>`);
  const pageIds = pages.map((pageLines, pageIndex) => {
    const stream = pageLines
      .map((line, index) => {
        const fontSize = pageIndex === 0 && index === 0 ? 14 : 9;
        const y = 800 - index * 15;
        return `BT /F1 ${fontSize} Tf 40 ${y} Td <${toUtf16BeHex(line)}> Tj ET\n`;
      })
      .join("");
    const contentId = addObject(`<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}endstream`);
    return addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
  });
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((content, index) => {
    offsets[index + 1] = Buffer.byteLength(pdf, "utf8");
    pdf += `${index + 1} 0 obj\n${content}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

function buildReportExportFile(data, payload = {}) {
  const format = normalizeExportFormat(payload.format);
  const rows = resolveReportExportRows(data, payload);
  if (!rows.length) throw new HttpError(400, "暂无报表数据可导出，请先查询有效数据");
  if (rows.length > REPORT_EXPORT_LIMIT) {
    throw new HttpError(400, "导出数据量过大，请缩小查询范围，分批次导出");
  }
  return {
    reportType: data.reportType,
    format,
    rowCount: rows.length,
    fileName: reportExportFileName(data, format),
    contentType:
      format === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    content: format === "pdf" ? buildReportPdfBuffer(data, rows) : buildReportXlsxBuffer(data, rows),
  };
}

function ensureModule(moduleKey) {
  if (!moduleKeySet.has(moduleKey)) {
    throw new HttpError(404, `Module '${moduleKey}' not found`);
  }
}

function codePrefix(moduleKey) {
  return moduleKey
    .split("-")
    .map((p) => p.slice(0, 3).toUpperCase())
    .join("")
    .slice(0, 8);
}

function buildCloneCode(sourceCode, moduleKey, sourceId = "") {
  const suffix = `-C${String(sourceId || "").slice(-3)}${Date.now().toString(36).slice(-5).toUpperCase()}`;
  return `${String(sourceCode || codePrefix(moduleKey)).slice(0, Math.max(1, 20 - suffix.length))}${suffix}`;
}

export function getModuleCatalog() {
  return prdModules;
}

export async function listRecords(moduleKey, query = {}) {
  ensureModule(moduleKey);
  if (hasDirectModule(moduleKey)) {
    return listDirectModuleRecords(moduleKey, query);
  }
  const db = await readDb();
  const source = db.records[moduleKey] || [];
  const keyword = String(query.keyword || "").trim().toLowerCase();
  const status = query.status;

  let items = source.filter((it) => it.deleteFlag !== 1);
  if (status !== undefined && status !== "") {
    items = items.filter((it) => String(it.status ?? 1) === String(status));
  }
  if (keyword) {
    items = items.filter((it) => {
      const text = JSON.stringify(it).toLowerCase();
      return text.includes(keyword);
    });
  }

  const page = Math.max(Number(query.page || 1), 1);
  const pageSize = Math.max(Number(query.pageSize || 20), 1);
  const total = items.length;
  const data = items.slice((page - 1) * pageSize, page * pageSize);

  return { total, page, pageSize, data };
}

export async function getRecord(moduleKey, id) {
  ensureModule(moduleKey);
  if (hasDirectModule(moduleKey)) {
    return getDirectModuleRecord(moduleKey, id);
  }
  const db = await readDb();
  const item = (db.records[moduleKey] || []).find(
    (it) => Number(it.id) === Number(id) && it.deleteFlag !== 1
  );
  if (!item) throw new HttpError(404, "Record not found");
  return item;
}

export async function createRecord(moduleKey, payload) {
  ensureModule(moduleKey);
  if (hasDirectModule(moduleKey)) {
    return createDirectModuleRecord(moduleKey, payload);
  }
  const db = await readDb();
  const bucket = db.records[moduleKey] || [];
  const id = nextId(bucket);
  const timestamp = nowISO();

  const record = {
    id,
    code: payload.code || `${codePrefix(moduleKey)}${String(id).padStart(4, "0")}`,
    name: payload.name || payload.title || `${moduleKey}-${id}`,
    ...payload,
    status: payload.status ?? 1,
    bizStatus: payload.bizStatus || "draft",
    deleteFlag: 0,
    createTime: timestamp,
    updateTime: timestamp
  };

  bucket.push(record);
  db.records[moduleKey] = bucket;
  await writeDb(db);
  return record;
}

export async function updateRecord(moduleKey, id, payload) {
  ensureModule(moduleKey);
  if (hasDirectModule(moduleKey)) {
    return updateDirectModuleRecord(moduleKey, id, payload);
  }
  const db = await readDb();
  const bucket = db.records[moduleKey] || [];
  const index = bucket.findIndex((it) => Number(it.id) === Number(id) && it.deleteFlag !== 1);
  if (index < 0) throw new HttpError(404, "Record not found");

  const next = {
    ...bucket[index],
    ...payload,
    updateTime: nowISO()
  };
  bucket[index] = next;
  db.records[moduleKey] = bucket;
  await writeDb(db);
  return next;
}

export async function removeRecord(moduleKey, id) {
  if (hasDirectModule(moduleKey)) {
    return removeDirectModuleRecord(moduleKey, id);
  }
  return updateRecord(moduleKey, id, { deleteFlag: 1, status: 0, bizStatus: "deleted" });
}

export async function setEnabled(moduleKey, id, enabled) {
  if (hasDirectModule(moduleKey)) {
    return setDirectModuleEnabled(moduleKey, id, enabled);
  }
  return updateRecord(moduleKey, id, { status: enabled ? 1 : 0 });
}

export async function submitForApproval(moduleKey, id) {
  if (hasDirectModule(moduleKey)) {
    return setDirectModuleBizStatus(moduleKey, id, "submitted");
  }
  return updateRecord(moduleKey, id, { bizStatus: "submitted" });
}

export async function approveRecord(moduleKey, id, comment = "") {
  if (hasDirectModule(moduleKey)) {
    return setDirectModuleBizStatus(moduleKey, id, "approved", comment);
  }
  return updateRecord(moduleKey, id, { bizStatus: "approved", approveComment: comment });
}

export async function rejectRecord(moduleKey, id, comment = "") {
  if (hasDirectModule(moduleKey)) {
    return setDirectModuleBizStatus(moduleKey, id, "rejected", comment);
  }
  return updateRecord(moduleKey, id, { bizStatus: "rejected", rejectComment: comment });
}

export async function resetUserPassword(id) {
  if (hasDirectModule("users")) {
    return resetDirectUserPassword(id);
  }
  return updateRecord("users", id, {
    passwordResetAt: nowISO(),
    defaultPassword: "123456a"
  });
}

export async function listTemplates(moduleKey) {
  ensureModule(moduleKey);
  const direct = await listDirectModuleTemplates(moduleKey);
  if (direct) return direct;
  const db = await readDb();
  return (db.templates[moduleKey] || []).filter((it) => it.deleteFlag !== 1);
}

export async function createTemplate(moduleKey, payload) {
  ensureModule(moduleKey);
  const direct = await createDirectModuleTemplate(moduleKey, payload);
  if (direct) {
    if (moduleKey === "report-center") {
      await logReportTemplateAction("templateCreate", direct, {
        operator: payload.createUser || "admin",
      });
    }
    return direct;
  }
  const db = await readDb();
  const bucket = db.templates[moduleKey] || [];
  const id = nextId(bucket);
  const tpl = {
    id,
    templateName: payload.templateName || `${moduleKey}-template-${id}`,
    isDefault: payload.isDefault ? 1 : 0,
    content: payload.content || { sections: [] },
    createUser: payload.createUser || "admin",
    createTime: nowISO(),
    updateTime: nowISO(),
    deleteFlag: 0
  };
  if (tpl.isDefault === 1) {
    for (const item of bucket) item.isDefault = 0;
  }
  bucket.push(tpl);
  db.templates[moduleKey] = bucket;
  await writeDb(db);
  if (moduleKey === "report-center") {
    await logReportTemplateAction("templateCreate", tpl, {
      operator: payload.createUser || "admin",
      reportType: payload.templateType || tpl.content?.reportType,
    });
  }
  return tpl;
}

export async function updateTemplate(moduleKey, id, payload) {
  ensureModule(moduleKey);
  const direct = await updateDirectModuleTemplate(moduleKey, id, payload);
  if (direct) {
    if (moduleKey === "report-center") {
      const action = payload.deleteFlag === 1
        ? "templateDelete"
        : payload.isDefault === 1
          ? "templateSetDefault"
          : "templateUpdate";
      await logReportTemplateAction(action, direct, {
        operator: payload.createUser || "admin",
      });
    }
    return direct;
  }
  const db = await readDb();
  const bucket = db.templates[moduleKey] || [];
  const index = bucket.findIndex((it) => Number(it.id) === Number(id) && it.deleteFlag !== 1);
  if (index < 0) throw new HttpError(404, "Template not found");

  if (payload.isDefault === 1) {
    for (const item of bucket) item.isDefault = 0;
  }

  bucket[index] = {
    ...bucket[index],
    ...payload,
    updateTime: nowISO()
  };
  db.templates[moduleKey] = bucket;
  await writeDb(db);
  if (moduleKey === "report-center") {
    const action = payload.deleteFlag === 1
      ? "templateDelete"
      : payload.isDefault === 1
        ? "templateSetDefault"
        : "templateUpdate";
    await logReportTemplateAction(action, bucket[index], {
      operator: payload.createUser || "admin",
      reportType: payload.templateType || bucket[index].content?.reportType,
    });
  }
  return bucket[index];
}

export async function deleteTemplate(moduleKey, id) {
  const direct = await updateDirectModuleTemplate(moduleKey, id, { deleteFlag: 1, isDefault: 0 });
  if (direct) return direct;
  return updateTemplate(moduleKey, id, { deleteFlag: 1, isDefault: 0 });
}

export async function setDefaultTemplate(moduleKey, id) {
  const direct = await setDirectModuleDefaultTemplate(moduleKey, id);
  if (direct) return direct;
  if (moduleKey === "report-center") {
    const db = await readDb();
    const bucket = db.templates[moduleKey] || [];
    const target = bucket.find((item) => Number(item.id) === Number(id) && item.deleteFlag !== 1);
    if (!target) throw new HttpError(404, "Template not found");
    const targetType = reportTemplateType(target);
    for (const item of bucket) {
      if (reportTemplateType(item) === targetType) item.isDefault = 0;
    }
    target.isDefault = 1;
    target.updateTime = nowISO();
    db.templates[moduleKey] = bucket;
    await writeDb(db);
    await logReportTemplateAction("templateSetDefault", target, {
      operator: target.createUser || "admin",
      reportType: targetType,
    });
    return target;
  }
  return updateTemplate(moduleKey, id, { isDefault: 1 });
}

export async function getWorkflow(moduleKey) {
  ensureModule(moduleKey);
  const approvalNodes = await getPersistedWorkflow("prd", moduleKey);
  return { approvalNodes, enabled: approvalNodes.length ? 1 : 0 };
}

export async function setWorkflow(moduleKey, workflow) {
  ensureModule(moduleKey);
  const approvalNodes = await savePersistedWorkflow(
    "prd",
    moduleKey,
    Array.isArray(workflow.approvalNodes) ? workflow.approvalNodes : []
  );
  return {
    approvalNodes,
    enabled: workflow.enabled === 0 ? 0 : 1,
    updateTime: nowISO(),
  };
}

export async function exportModuleData(moduleKey, query = {}) {
  const result = await listRecords(moduleKey, { ...query, page: 1, pageSize: query.pageSize || 100000 });
  const moduleMeta = prdModules.find((item) => item.key === moduleKey);
  return {
    moduleKey,
    moduleName: moduleMeta?.name || moduleKey,
    total: result.total,
    exportedAt: nowISO(),
    format: query.format || "excel",
    rows: result.data
  };
}

export async function printModuleData(moduleKey, payload = {}) {
  ensureModule(moduleKey);
  const templates = await listTemplates(moduleKey);
  const chosen = templates.find((t) => Number(t.id) === Number(payload.templateId)) || templates.find((t) => t.isDefault === 1) || null;
  return {
    moduleKey,
    printedAt: nowISO(),
    template: chosen,
    ids: payload.ids || []
  };
}

function logReportAction(db, action, reportType, detail) {
  db.reportLogs.push({
    id: nextId(db.reportLogs),
    action,
    reportType,
    detail,
    operateTime: nowISO(),
    operateUser: detail?.operator || "admin",
    ipAddress: detail?.ipAddress || "",
    operateResult: detail?.operateResult || "success"
  });
}

async function logReportTemplateAction(action, template, detail = {}) {
  const db = await readDb();
  const reportType = template?.templateType || detail.reportType || "report-center";
  const payload = {
    templateId: template?.id || null,
    templateName: template?.templateName || "",
    operator: detail.operator || template?.createUser || "admin",
    reportType,
    ...detail,
  };
  logReportAction(db, action, reportType, payload);
  await saveDirectReportLog(action, reportType, payload);
  await writeDb(db);
}

function ensureDateRange(filters = {}) {
  const startDate = String(filters.startDate || "").trim();
  const endDate = String(filters.endDate || "").trim();
  if (!startDate || !endDate) return { startDate: "", endDate: "" };
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T23:59:59.999Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw new HttpError(400, "请设置有效的报表时间范围");
  }
  return { startDate, endDate, start, end };
}

function filterByTime(items, fieldName, range) {
  if (!range.start || !range.end) return items;
  return items.filter((item) => {
    const value = item[fieldName] || item.updateTime || item.createTime;
    if (!value) return true;
    const time = new Date(value);
    return !Number.isNaN(time.getTime()) && time >= range.start && time <= range.end;
  });
}

function isOnOrBeforeReportEnd(value, range = {}) {
  if (!range.end) return true;
  if (!value) return true;
  const time = new Date(value);
  return !Number.isNaN(time.getTime()) && time <= range.end;
}

function isWithinReportRange(value, range = {}) {
  if (!range.start || !range.end) return true;
  if (!value) return false;
  const time = new Date(value);
  return !Number.isNaN(time.getTime()) && time >= range.start && time <= range.end;
}

function filterByKeyword(items, filters = {}) {
  const normalizedWarehouses = normalizeReportFilterValues(filters.warehouse);
  const normalizedMaterials = normalizeReportFilterValues(filters.material);
  return items.filter((item) => {
    if (normalizedWarehouses.length && !matchesReportFieldValues(collectWarehouseValues(item), normalizedWarehouses)) {
      return false;
    }
    if (normalizedMaterials.length && !matchesReportFieldValues(collectMaterialValues(item), normalizedMaterials)) {
      return false;
    }
    return true;
  });
}

function normalizeReportFilterText(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeReportOptionKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");
}

function matchesStatusFilter(status, expectedStatus) {
  const statusKey = normalizeReportOptionKey(status);
  const expectedKey = normalizeReportOptionKey(expectedStatus);
  if (!expectedKey) return true;
  if (!statusKey) return false;
  if (statusKey === expectedKey) return true;
  const approvingKeys = new Set([
    "submitted",
    "pending",
    "approving",
    "approvaling",
    "inapproval",
    "pendingapproval",
    "reviewing",
    "auditing",
    "audit",
  ]);
  return approvingKeys.has(expectedKey) && approvingKeys.has(statusKey);
}

function normalizeReportFilterValues(value) {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return values.map((item) => normalizeReportFilterText(item)).filter(Boolean);
}

function compactReportValues(values) {
  return values
    .flat()
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
}

function matchesReportFieldValues(values, filters) {
  const normalizedValues = compactReportValues(values).map((item) => item.toLowerCase());
  if (!normalizedValues.length) return false;
  return filters.some((filter) =>
    normalizedValues.some((value) => value === filter || value.includes(filter))
  );
}

function collectWarehouseValues(item = {}) {
  const values = compactReportValues([
    item.warehouseCode,
    item.warehouseName,
    item.parentWarehouse,
    item.parentWarehouseCode,
    item.parentWarehouseName,
  ]);
  if (Array.isArray(item.lines)) {
    item.lines.forEach((line) => {
      values.push(...compactReportValues([
        line?.warehouseCode,
        line?.warehouseName,
        line?.parentWarehouseCode,
      ]));
    });
  }
  return values;
}

function collectMaterialValues(item = {}) {
  const values = compactReportValues([
    item.code,
    item.name,
    item.materialCode,
    item.materialName,
  ]);
  if (Array.isArray(item.lines)) {
    item.lines.forEach((line) => {
      values.push(...compactReportValues([
        line?.materialCode,
        line?.materialName,
      ]));
    });
  }
  return values;
}

function collectMaterialCodes(item = {}) {
  const codes = new Set();
  if (item.code) codes.add(String(item.code));
  if (item.materialCode) codes.add(String(item.materialCode));
  if (Array.isArray(item.lines)) {
    item.lines.forEach((line) => {
      if (line?.materialCode) codes.add(String(line.materialCode));
    });
  }
  return Array.from(codes);
}

function buildMaterialCodeSet(materials, filters = {}) {
  const materialCategory = normalizeReportFilterText(filters.materialCategory);
  if (!materialCategory) return null;

  const categoryAliases = {
    medicine: new Set(["medicine", "药品"]),
    consumable: new Set(["consumable", "耗材"]),
    equipment: new Set(["equipment", "器械"]),
  };

  const rows = materials.filter((item) => {
    if (materialCategory) {
      const aliases = categoryAliases[materialCategory] || new Set([materialCategory]);
      const categoryValue = normalizeReportFilterText(item.category || item.categoryName);
      if (!aliases.has(categoryValue)) {
        return false;
      }
    }
    return true;
  });

  return new Set(
    rows
      .map((item) => String(item.code || item.materialCode || ""))
      .filter(Boolean)
  );
}

function isInventoryCompletedStatus(status) {
  const normalized = normalizeReportFilterText(status);
  return INVENTORY_COMPLETED_STATUSES.has(normalized) || INVENTORY_COMPLETED_STATUSES.has(String(status || ""));
}

function stockBucketKey(materialCode, warehouseCode) {
  return `${warehouseCode || ""}::${materialCode || ""}`;
}

function stockBucketDate(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";
  return formatReportDateValue(text).slice(0, 10);
}

function latestStockBucketDate(left, right) {
  const leftText = stockBucketDate(left);
  const rightText = stockBucketDate(right);
  if (!leftText) return rightText;
  if (!rightText) return leftText;
  return rightText > leftText ? rightText : leftText;
}

function addStockBucket(map, materialCode, warehouseCode, quantityDelta, amountDelta = 0, changeDate = "") {
  if (!materialCode || !warehouseCode) return;
  const key = stockBucketKey(materialCode, warehouseCode);
  const current = map.get(key) || { materialCode, warehouseCode, stockQty: 0, stockAmount: 0, asOfDate: "" };
  current.stockQty = round2(current.stockQty + Number(quantityDelta || 0));
  current.stockAmount = round2(current.stockAmount + Number(amountDelta || 0));
  current.asOfDate = latestStockBucketDate(current.asOfDate, changeDate);
  map.set(key, current);
}

function buildWarehouseInventoryMap(business = {}, materials = [], range = {}) {
  const materialPriceMap = new Map(
    (materials || []).map((item) => [String(item.code || item.materialCode || ""), Number(item.price || item.referencePrice || 0)])
  );
  const stockMap = new Map();

  for (const row of business.inventoryOpenings || []) {
    if (row.deleteFlag === 1 || !isInventoryCompletedStatus(row.bizStatus ?? row.auditStatus ?? row.audit_status)) continue;
    if (!isOnOrBeforeReportEnd(row.createTime || row.create_time, range)) continue;
    const materialCode = row.materialCode || row.material_code;
    const warehouseCode = row.warehouseCode || row.warehouse_code;
    const openingQty = Number(row.openingQty ?? row.opening_qty ?? 0);
    addStockBucket(
      stockMap,
      materialCode,
      warehouseCode,
      openingQty,
      openingQty * Number(materialPriceMap.get(String(materialCode)) || 0),
      row.createTime || row.create_time
    );
  }

  const movements = [
    { rows: business.stockIns || [], statusKey: "status", dateKey: "inboundTime", sign: 1 },
    { rows: business.stockOuts || [], statusKey: "status", dateKey: "outboundTime", sign: -1 },
    { rows: business.returnOrders || [], statusKey: "status", dateKey: "returnDate", sign: -1 },
    { rows: business.lossOrders || [], statusKey: "status", dateKey: "lossDate", sign: -1 },
    { rows: business.overflowOrders || [], statusKey: "status", dateKey: "overflowDate", sign: 1 },
  ];

  for (const movement of movements) {
    for (const order of movement.rows) {
      if (order.deleteFlag === 1 || !isInventoryCompletedStatus(order[movement.statusKey])) continue;
      const movementDate = order[movement.dateKey] || order.createTime;
      if (!isOnOrBeforeReportEnd(movementDate, range)) continue;
      for (const line of order.lines || []) {
        addStockBucket(
          stockMap,
          line.materialCode,
          order.warehouseCode,
          movement.sign * Number(line.quantity || 0),
          movement.sign * Number(line.amount || 0),
          movementDate
        );
      }
    }
  }

  for (const order of business.stockChecks || []) {
    if (order.deleteFlag === 1 || !isInventoryCompletedStatus(order.status)) continue;
    const checkDate = order.checkDate || order.createTime;
    if (!isOnOrBeforeReportEnd(checkDate, range)) continue;
    for (const line of order.lines || []) {
      addStockBucket(
        stockMap,
        line.materialCode,
        order.warehouseCode,
        Number(line.diffQuantity || 0),
        Number(line.diffAmount || 0),
        checkDate
      );
    }
  }

  return stockMap;
}

function filterReportItems(items, filters = {}, options = {}) {
  const documentStatus = normalizeReportOptionKey(filters.documentStatus);
  const userId = normalizeReportFilterText(filters.userId);
  const stockMovementType = normalizeReportOptionKey(filters.stockMovementType);
  const invoiceType = normalizeReportFilterText(filters.invoiceType);
  const temporaryStatus = normalizeReportFilterText(filters.temporaryStatus);
  const materialCodeSet = options.materialCodeSet || null;
  const defaultMovementType = normalizeReportOptionKey(options.defaultMovementType);

  return items.filter((item) => {
    const itemText = JSON.stringify(item).toLowerCase();
    const itemMovementTypes = [
      defaultMovementType,
      normalizeReportOptionKey(item.changeType),
      normalizeReportOptionKey(item.relatedOrderType),
      normalizeReportOptionKey(item.orderType),
      normalizeReportOptionKey(item.moduleKey),
    ].filter(Boolean);
    const itemMaterialCodes = collectMaterialCodes(item);

    if (documentStatus && !matchesStatusFilter(item.status, documentStatus)) return false;
    if (userId && !itemText.includes(userId)) return false;
    if (stockMovementType && itemMovementTypes.length && !itemMovementTypes.includes(stockMovementType)) {
      return false;
    }
    if (materialCodeSet && itemMaterialCodes.length && !itemMaterialCodes.some((code) => materialCodeSet.has(code))) {
      return false;
    }
    if (invoiceType && item.invoiceType !== undefined && normalizeReportFilterText(item.invoiceType) !== invoiceType) {
      return false;
    }
    if (
      temporaryStatus &&
      item.temporaryStatus !== undefined &&
      normalizeReportFilterText(item.temporaryStatus) !== temporaryStatus
    ) {
      return false;
    }
    return true;
  });
}

function isSuperAdminUser(currentUser = null) {
  return Boolean(currentUser?.roles?.some((role) => Number(role.id) === 1));
}

function applyReportDataScope(filters = {}, business = {}, currentUser = null) {
  if (!currentUser || isSuperAdminUser(currentUser)) return filters;

  const managedWarehouses = (business.warehouses || [])
    .filter((item) => Number(item.enabled ?? item.status ?? 1) === 1)
    .filter((item) => Number(item.manager) === Number(currentUser.id));
  if (!managedWarehouses.length) {
    return { ...filters, warehouse: ["__no_accessible_warehouse__"] };
  }

  const requested = normalizeReportFilterValues(filters.warehouse);
  const scopedWarehouses = requested.length
    ? managedWarehouses.filter((item) => matchesReportFieldValues([item.code, item.name], requested))
    : managedWarehouses;

  return {
    ...filters,
    warehouse: scopedWarehouses.length
      ? scopedWarehouses.map((item) => item.code)
      : ["__no_accessible_warehouse__"],
  };
}

function toRowsFromMap(map, columns) {
  return Array.from(map.values()).map((row) => {
    const result = {};
    for (const column of columns) result[column.key] = row[column.key];
    return result;
  });
}

function buildPsiMonthly(stockIns, stockOuts, materials, range, warehouses = [], warehouseInventoryMap = new Map()) {
  const bucket = new Map();
  const warehouseNameMap = new Map((warehouses || []).map((item) => [item.code, item.name]));
  for (const order of filterByTime(stockIns, "inboundTime", range)) {
    for (const line of order.lines || []) {
      const month = String(order.inboundTime || order.createTime || "").slice(0, 7);
      const warehouseCode = order.warehouseCode || "";
      const key = `${month}::${warehouseCode}::${line.materialCode}`;
      const current = bucket.get(key) || {
        month,
        materialCode: line.materialCode,
        materialName: line.materialName,
        warehouseCode,
        warehouseName: warehouseNameMap.get(warehouseCode) || "",
        stockInQty: 0,
        stockInAmount: 0,
        stockOutQty: 0,
        stockOutAmount: 0,
      };
      current.stockInQty += Number(line.quantity || 0);
      current.stockInAmount += Number(line.amount || 0);
      bucket.set(key, current);
    }
  }
  for (const order of filterByTime(stockOuts, "outboundTime", range)) {
    for (const line of order.lines || []) {
      const month = String(order.outboundTime || order.createTime || "").slice(0, 7);
      const warehouseCode = order.warehouseCode || "";
      const key = `${month}::${warehouseCode}::${line.materialCode}`;
      const current = bucket.get(key) || {
        month,
        materialCode: line.materialCode,
        materialName: line.materialName,
        warehouseCode,
        warehouseName: warehouseNameMap.get(warehouseCode) || "",
        stockInQty: 0,
        stockInAmount: 0,
        stockOutQty: 0,
        stockOutAmount: 0,
      };
      current.stockOutQty += Number(line.quantity || 0);
      current.stockOutAmount += Number(line.amount || 0);
      bucket.set(key, current);
    }
  }
  const rows = toRowsFromMap(bucket, [
    { key: "month" },
    { key: "materialCode" },
    { key: "materialName" },
    { key: "warehouseCode" },
    { key: "warehouseName" },
    { key: "stockInQty" },
    { key: "stockInAmount" },
    { key: "stockOutQty" },
    { key: "stockOutAmount" }
  ]).map((row) => {
    const material = materials.find((item) => item.code === row.materialCode);
    const warehouseStock = warehouseInventoryMap.get(stockBucketKey(row.materialCode, row.warehouseCode));
    return {
      ...row,
      endingQty: warehouseStock ? Number(warehouseStock.stockQty || 0) : Number(material?.stockQty || 0),
      endingAmount: warehouseStock ? Number(warehouseStock.stockAmount || 0) : Number(material?.stockAmount || 0)
    };
  });
  return {
    columns: [
      { key: "month", label: "月份" },
      { key: "materialCode", label: "物资编码" },
      { key: "materialName", label: "物资名称" },
      { key: "warehouseCode", label: "库房编码" },
      { key: "warehouseName", label: "库房名称" },
      { key: "stockInQty", label: "入库数量" },
      { key: "stockInAmount", label: "入库金额" },
      { key: "stockOutQty", label: "出库数量" },
      { key: "stockOutAmount", label: "出库金额" },
      { key: "endingQty", label: "期末数量" },
      { key: "endingAmount", label: "期末金额" }
    ],
    rows
  };
}

function buildMaterialCategoryMap(materials = []) {
  const map = new Map();
  for (const item of materials || []) {
    const code = String(item.code || item.materialCode || "");
    if (!code) continue;
    map.set(code, item.categoryName || item.category || "未分类");
  }
  return map;
}

function buildHeaderSummary(items, dateField, keyLabel, materials = [], materialCodeSet = null) {
  const map = new Map();
  const categoryMap = buildMaterialCategoryMap(materials);
  for (const order of items) {
    const month = String(order[dateField] || order.createTime || "").slice(0, 7);
    const mode = order.mode || "manual";
    const modeLabel = previewValueLabel("category", mode);
    const sourceLines = Array.isArray(order.lines) && order.lines.length
      ? order.lines
      : [{ materialCode: "", quantity: order.totalQuantity, amount: order.totalAmount }];
    const lines = materialCodeSet
      ? sourceLines.filter((line) => materialCodeSet.has(String(line.materialCode || "")))
      : sourceLines;
    for (const line of lines) {
      const materialCategory = categoryMap.get(String(line.materialCode || "")) || "未分类";
      const key = `${month}::${modeLabel}::${materialCategory}`;
      const current = map.get(key) || {
        month,
        category: modeLabel,
        materialCategory,
        orderCount: 0,
        totalQuantity: 0,
        totalAmount: 0,
        orderNoSet: new Set(),
      };
      const orderToken = String(order.orderNo || order.id || `${month}-${mode}`);
      if (!current.orderNoSet.has(orderToken)) {
        current.orderNoSet.add(orderToken);
        current.orderCount += 1;
      }
      current.totalQuantity += Number(line.quantity || 0);
      current.totalAmount += Number(line.amount || 0);
      map.set(key, current);
    }
  }
  return {
    columns: [
      { key: "month", label: "月份" },
      { key: "category", label: keyLabel },
      { key: "materialCategory", label: "物资分类" },
      { key: "orderCount", label: "单据数" },
      { key: "totalQuantity", label: "总数量" },
      { key: "totalAmount", label: "总金额" }
    ],
    rows: toRowsFromMap(map, [
      { key: "month" },
      { key: "category" },
      { key: "materialCategory" },
      { key: "orderCount" },
      { key: "totalQuantity" },
      { key: "totalAmount" }
    ])
  };
}

function activeWarehouses(warehouses = [], filters = {}) {
  const warehouseFilters = normalizeReportFilterValues(filters.warehouse);
  const rows = (warehouses || [])
    .filter((item) => Number(item.enabled ?? item.status ?? 1) === 1)
    .filter((item) => {
      if (!warehouseFilters.length) return true;
      return matchesReportFieldValues([item.code, item.name], warehouseFilters);
    })
    .map((item) => ({ code: item.code || "", name: item.name || "" }));
  if (rows.length || warehouseFilters.length) return rows;
  return [{ code: "", name: "" }];
}

function warningConfigFor(warningConfigs = [], materialCode, warehouseCode) {
  return (warningConfigs || []).find((item) => {
    if (Number(item.deleteFlag || 0) === 1) return false;
    if (Number(item.isValid ?? item.is_valid ?? 1) !== 1) return false;
    return String(item.materialCode || item.material_code || "") === String(materialCode || "") &&
      String(item.warehouseCode || item.warehouse_code || "") === String(warehouseCode || "");
  }) || null;
}

function inventoryStatusForQuantity(quantity, config) {
  if (config) {
    const minQty = Number(config.minQty ?? config.minStock ?? config.min_stock ?? 0);
    const maxQty = Number(config.maxQty ?? config.maxStock ?? config.max_stock ?? 0);
    if (Number.isFinite(minQty) && quantity <= minQty) return "shortage";
    if (Number.isFinite(maxQty) && maxQty > 0 && quantity >= maxQty) return "excess";
  }
  return quantity < 0 ? "shortage" : "normal";
}

function buildCurrentInventory(materials, business = {}, filters = {}, warehouseInventoryMap = new Map()) {
  const expectedStatus = normalizeReportFilterText(filters.inventoryStatus);
  const warehouses = activeWarehouses(business.warehouses || [], filters);
  const range = ensureDateRange(filters);
  const defaultAsOfDate = String(filters.endDate || todayText()).slice(0, 10);
  const rows = [];
  for (const warehouse of warehouses) {
    for (const item of materials) {
      const config = warningConfigFor(business.warningConfigs || [], item.code, warehouse.code);
      const warehouseStock = warehouseInventoryMap.get(stockBucketKey(item.code, warehouse.code));
      const rowAsOfDate =
        warehouseStock?.asOfDate ||
        stockBucketDate(item.updateTime || item.createTime) ||
        (range.start && range.end ? "" : defaultAsOfDate);
      if (!isWithinReportRange(rowAsOfDate, range)) continue;
      const stockQty = Number(warehouseStock?.stockQty || 0);
      const stockAmount = Number(warehouseStock?.stockAmount ?? stockQty * Number(item.price || 0));
      const inventoryStatus = inventoryStatusForQuantity(stockQty, config);
      if (expectedStatus && inventoryStatus !== expectedStatus) continue;
      rows.push({
        code: item.code,
        name: item.name,
        warehouseCode: warehouse.code,
        warehouseName: warehouse.name,
        specification: item.specification,
        unit: item.unit,
        stockQty,
        stockAmount,
        asOfDate: rowAsOfDate,
        minQty: config ? Number(config.minQty ?? config.minStock ?? config.min_stock ?? 0) : "",
        maxQty: config ? Number(config.maxQty ?? config.maxStock ?? config.max_stock ?? 0) : "",
        inventoryStatus,
      });
    }
  }
  return {
    columns: [
      { key: "code", label: "物资编码" },
      { key: "name", label: "物资名称" },
      { key: "warehouseCode", label: "库房编码" },
      { key: "warehouseName", label: "库房名称" },
      { key: "specification", label: "规格型号" },
      { key: "unit", label: "单位" },
      { key: "stockQty", label: "当前库存" },
      { key: "stockAmount", label: "当前库存金额" },
      { key: "asOfDate", label: "统计截止日期" },
      { key: "minQty", label: "最低库存" },
      { key: "maxQty", label: "最高库存" },
      { key: "inventoryStatus", label: "库存状态" }
    ],
    rows
  };
}

const REPORT_ORDER_COLLECTIONS = {
  purchase: "purchaseOrders",
  purchaseOrder: "purchaseOrders",
  requisition: "requisitions",
  stockIn: "stockIns",
  stockOut: "stockOuts",
  stockCheck: "stockChecks",
  returnOrder: "returnOrders",
  lossOrder: "lossOrders",
  overflowOrder: "overflowOrders",
};

function buildReportOrderLookup(business = {}) {
  const lookup = new Map();
  for (const [moduleKey, collectionKey] of Object.entries(REPORT_ORDER_COLLECTIONS)) {
    for (const order of business[collectionKey] || []) {
      if (order?.id === undefined || order?.id === null) continue;
      lookup.set(`${normalizeReportOptionKey(moduleKey)}:${order.id}`, order);
    }
  }
  return lookup;
}

function resolveRelatedOrderNo(changeLog = {}, orderLookup = new Map()) {
  if (changeLog.relatedOrderNo) return changeLog.relatedOrderNo;
  const relatedOrderType = normalizeReportOptionKey(changeLog.relatedOrderType);
  const relatedOrderId = changeLog.relatedOrderId;
  const relatedOrder = orderLookup.get(`${relatedOrderType}:${relatedOrderId}`);
  return relatedOrder?.orderNo || relatedOrderId || "";
}

function resolveRelatedOrder(changeLog = {}, orderLookup = new Map()) {
  const relatedOrderType = normalizeReportOptionKey(changeLog.relatedOrderType);
  const relatedOrderId = changeLog.relatedOrderId;
  return orderLookup.get(`${relatedOrderType}:${relatedOrderId}`) || null;
}

function inventoryLedgerCode(materialCode, warehouseCode) {
  return [warehouseCode, materialCode].filter(Boolean).join("-") || materialCode || "";
}

function buildInventoryLedger(changeLogs, materials, range, business = {}) {
  const materialNameMap = new Map(materials.map((item) => [item.code, item.name]));
  const orderLookup = buildReportOrderLookup(business);
  return {
    columns: [
      { key: "operateTime", label: "操作时间" },
      { key: "inventoryCode", label: "库存编码" },
      { key: "materialCode", label: "物资编码" },
      { key: "materialName", label: "物资名称" },
      { key: "warehouseCode", label: "库房编码" },
      { key: "changeType", label: "变动类型" },
      { key: "changeQuantity", label: "变动数量" },
      { key: "changeAmount", label: "变动金额" },
      { key: "relatedOrderType", label: "关联单据类型" },
      { key: "relatedOrderNo", label: "关联单据号" }
    ],
    rows: filterByTime(changeLogs, "operateTime", range).map((item) => {
      const relatedOrder = resolveRelatedOrder(item, orderLookup);
      const warehouseCode = item.warehouseCode || relatedOrder?.warehouseCode || "";
      return {
        operateTime: item.operateTime,
        inventoryCode: item.inventoryCode || inventoryLedgerCode(item.materialCode, warehouseCode),
        materialCode: item.materialCode,
        materialName: materialNameMap.get(item.materialCode) || item.materialCode,
        warehouseCode,
        changeType: item.changeType,
        changeQuantity: item.changeQuantity,
        changeAmount: item.changeAmount,
        relatedOrderType: item.relatedOrderType,
        relatedOrderId: item.relatedOrderId,
        relatedOrderNo: resolveRelatedOrderNo(item, orderLookup)
      };
    })
  };
}

function buildOrderDetailRows(orders, dateField, typeLabel, range) {
  const rows = [];
  for (const order of filterByTime(orders, dateField, range)) {
    for (const line of order.lines || []) {
      rows.push({
        orderNo: order.orderNo,
        orderType: typeLabel,
        operateDate: order[dateField] || order.createTime,
        warehouseCode: order.warehouseCode || "",
        materialCode: line.materialCode,
        materialName: line.materialName,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        amount: line.amount
      });
    }
  }
  return rows;
}

function summarizeReport(rows, columns) {
  const numericColumns = columns.filter((column) => rows.some((row) => typeof row[column.key] === "number"));
  const totals = {};
  for (const column of numericColumns) {
    totals[column.key] = rows.reduce((sum, row) => sum + Number(row[column.key] || 0), 0);
  }
  return {
    totalRows: rows.length,
    totals,
    generatedAt: nowISO()
  };
}

async function buildReportDataset(payload = {}) {
  const reportType = payload.reportType || "inventory-current";
  const sourceFilters = payload.filters || {};
  const business = await readBusinessDb();
  const filters = applyReportDataScope(sourceFilters, business, payload.currentUser);
  const range = ensureDateRange(filters);
  const materialCodeSet = buildMaterialCodeSet(business.materials || [], filters);
  const materials = filterReportItems(filterByKeyword(business.materials || [], { ...filters, warehouse: [] }), filters, {
    materialCodeSet,
  });
  const warehouseInventoryMap = buildWarehouseInventoryMap(business, business.materials || [], range);
  const purchaseOrders = filterReportItems(
    filterByKeyword((business.purchaseOrders || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet }
  );
  const stockIns = filterReportItems(
    filterByKeyword((business.stockIns || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet, defaultMovementType: "stockIn" }
  );
  const stockOuts = filterReportItems(
    filterByKeyword((business.stockOuts || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet, defaultMovementType: "stockOut" }
  );
  const returnOrders = filterReportItems(
    filterByKeyword((business.returnOrders || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet, defaultMovementType: "returnOrder" }
  );
  const lossOrders = filterReportItems(
    filterByKeyword((business.lossOrders || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet, defaultMovementType: "lossOrder" }
  );
  const overflowOrders = filterReportItems(
    filterByKeyword((business.overflowOrders || []).filter((item) => item.deleteFlag !== 1), filters),
    filters,
    { materialCodeSet, defaultMovementType: "overflowOrder" }
  );
  const logs = filterReportItems(
    filterByKeyword(business.inventoryChangeLogs || [], filters),
    filters,
    { materialCodeSet }
  );

  let dataset;
  if (reportType === "finance-psi") {
    dataset = buildPsiMonthly(stockIns, stockOuts, materials, range, business.warehouses || [], warehouseInventoryMap);
  } else if (reportType === "finance-stockin") {
    dataset = buildHeaderSummary(filterByTime(stockIns, "inboundTime", range), "inboundTime", "入库方式", business.materials || [], materialCodeSet);
  } else if (reportType === "finance-stockout") {
    dataset = buildHeaderSummary(filterByTime(stockOuts, "outboundTime", range), "outboundTime", "分类", business.materials || [], materialCodeSet);
  } else if (reportType === "finance-temporary") {
    const rangedPurchaseOrders = filterByTime(purchaseOrders, "createTime", range);
    const rangedStockIns = filterByTime(stockIns, "inboundTime", range);
    dataset = {
      columns: [
        { key: "month", label: "月份" },
        { key: "pendingPurchaseAmount", label: "待入账采购金额" },
        { key: "pendingStockInAmount", label: "待入账入库金额" }
      ],
      rows: [
        {
          month: (range.startDate || todayText()).slice(0, 7),
          pendingPurchaseAmount: rangedPurchaseOrders.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0),
          pendingStockInAmount: rangedStockIns.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0)
        }
      ]
    };
  } else if (reportType === "finance-invoice") {
    const rangedPurchaseOrders = filterByTime(purchaseOrders, "createTime", range);
    const rangedReturnOrders = filterByTime(returnOrders, "returnDate", range);
    dataset = {
      columns: [
        { key: "source", label: "来源" },
        { key: "orderCount", label: "单据数" },
        { key: "totalAmount", label: "总金额" }
      ],
      rows: [
        { source: "purchaseOrders", orderCount: rangedPurchaseOrders.length, totalAmount: rangedPurchaseOrders.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) },
        { source: "returnOrders", orderCount: rangedReturnOrders.length, totalAmount: rangedReturnOrders.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) }
      ]
    };
  } else if (reportType === "inventory-current") {
    dataset = buildCurrentInventory(materials, business, filters, warehouseInventoryMap);
  } else if (reportType === "inventory-ledger") {
    dataset = buildInventoryLedger(logs, materials, range, business);
  } else if (reportType === "inventory-flow") {
    const inventoryLedger = buildInventoryLedger(logs, materials, range, business);
    dataset = {
      columns: [
        { key: "operateTime", label: "操作时间" },
        { key: "changeType", label: "变动类型" },
        { key: "materialCode", label: "物资编码" },
        { key: "changeQuantity", label: "数量" },
        { key: "changeAmount", label: "金额" }
      ],
      rows: inventoryLedger.rows
    };
  } else if (reportType === "inventory-detail") {
    dataset = {
      columns: [
        { key: "orderNo", label: "单据号" },
        { key: "orderType", label: "单据类型" },
        { key: "operateDate", label: "业务日期" },
        { key: "warehouseCode", label: "库房编码" },
        { key: "materialCode", label: "物资编码" },
        { key: "materialName", label: "物资名称" },
        { key: "quantity", label: "数量" },
        { key: "unitPrice", label: "单价" },
        { key: "amount", label: "金额" }
      ],
      rows: [
        ...buildOrderDetailRows(stockIns, "inboundTime", "stockIn", range),
        ...buildOrderDetailRows(stockOuts, "outboundTime", "stockOut", range),
        ...buildOrderDetailRows(returnOrders, "returnDate", "returnOrder", range),
        ...buildOrderDetailRows(lossOrders, "lossDate", "lossOrder", range),
        ...buildOrderDetailRows(overflowOrders, "overflowDate", "overflowOrder", range)
      ]
    };
  } else if (reportType === "inventory-purchase-ledger") {
    dataset = {
      columns: [
        { key: "orderNo", label: "采购单号" },
        { key: "purchaseDept", label: "采购部门" },
        { key: "purchaseUser", label: "采购员" },
        { key: "supplierCode", label: "供应商" },
        { key: "arrivalDeadline", label: "到货期限" },
        { key: "status", label: "状态" },
        { key: "totalQuantity", label: "数量" },
        { key: "totalAmount", label: "金额" }
      ],
      rows: filterByTime(purchaseOrders, "arrivalDeadline", range).map((item) => ({
        orderNo: item.orderNo,
        purchaseDept: item.purchaseDept,
        purchaseUser: item.purchaseUser,
        supplierCode: item.supplierCode,
        arrivalDeadline: item.arrivalDeadline,
        status: item.status,
        totalQuantity: item.totalQuantity,
        totalAmount: item.totalAmount
      }))
    };
  } else {
    throw new HttpError(400, "Unsupported report type");
  }

  return {
    reportType,
    filters,
    columns: dataset.columns,
    rows: dataset.rows || [],
    summary: summarizeReport(dataset.rows || [], dataset.columns)
  };
}

function todayText() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeBatchYear(value, label) {
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2000 || year > 2099) {
    throw new HttpError(400, `${label}必须在 2000-2099 之间`);
  }
  return year;
}

function dateText(year, month, day = 1) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthEndText(year, month) {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

function buildAccountingPeriodRows(startYear, endYear, periodType) {
  const rows = [];
  for (let year = startYear; year <= endYear; year += 1) {
    if (periodType === "季度") {
      for (let quarter = 1; quarter <= 4; quarter += 1) {
        const startMonth = (quarter - 1) * 3 + 1;
        const endMonth = quarter * 3;
        rows.push({
          code: `${year}Q${quarter}`,
          startDate: dateText(year, startMonth),
          endDate: monthEndText(year, endMonth),
        });
      }
    } else {
      for (let month = 1; month <= 12; month += 1) {
        rows.push({
          code: `${year}${String(month).padStart(2, "0")}`,
          startDate: dateText(year, month),
          endDate: monthEndText(year, month),
        });
      }
    }
  }
  return rows;
}

function normalizeDocumentRulePart(value, label) {
  const text = String(value ?? "").trim();
  if (text.length > 10) throw new HttpError(400, `${label}不能超过 10 个字符`);
  if (text && !/^[\x21-\x7E]*$/.test(text)) {
    throw new HttpError(400, `${label}仅支持字母、数字和英文符号`);
  }
  return text;
}

function buildDocumentRulePreview(payload = {}) {
  const prefix = normalizeDocumentRulePart(payload.prefix, "前缀");
  const suffix = normalizeDocumentRulePart(payload.suffix, "后缀");
  const serialLength = Number(payload.serialLength ?? 6);
  if (!Number.isInteger(serialLength) || serialLength < 1 || serialLength > 10) {
    throw new HttpError(400, "流水位数必须在 1-10 之间");
  }
  const serialNo = Number(payload.currentSerialNo ?? payload.startSerialNo ?? payload.serial ?? 1);
  if (!Number.isInteger(serialNo) || serialNo < 1) {
    throw new HttpError(400, "当前流水号必须大于 0");
  }
  return `${prefix}${String(serialNo).padStart(serialLength, "0")}${suffix}`;
}

function reportPrintTitle(reportType) {
  return REPORT_TYPE_LABELS[reportType] || prdModules.find((item) => item.key === reportType)?.name || reportType || "报表";
}

function reportTemplateType(template = {}) {
  return template.templateType || template.content?.reportType || template.content?.templateType || "";
}

function reportTemplatesForType(templates = [], reportType = "") {
  return templates.filter((item) => reportTemplateType(item) === reportType);
}

function previewValueLabel(field, value) {
  if (value === undefined || value === null || value === "") return "-";
  if (isReportCurrencyField(field)) return formatReportCurrency(value);
  const normalizedValue = normalizeReportOptionKey(value);
  const maps = {
    source: {
      purchaseOrders: "采购订单",
      returnOrders: "退货单",
    },
    status: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      approvaling: "审核中",
      inApproval: "审核中",
      pendingApproval: "审核中",
      reviewing: "审核中",
      auditing: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      success: "成功",
      failed: "失败",
      cancelled: "已取消",
      canceled: "已取消",
      normal: "正常",
      warning: "预警",
      locked: "冻结",
    },
    documentStatus: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      cancelled: "已取消",
    },
    inventoryStatus: {
      normal: "正常",
      shortage: "不足",
      excess: "超额",
    },
    bizStatus: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      success: "成功",
      failed: "失败",
      cancelled: "已取消",
    },
    auditStatus: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      success: "成功",
      failed: "失败",
      cancelled: "已取消",
    },
    orderType: {
      stockIn: "入库单",
      stockOut: "出库单",
      returnOrder: "退货单",
      lossOrder: "报损单",
      overflowOrder: "报溢单",
      purchaseOrder: "采购订单",
    },
    relatedOrderType: {
      stockIn: "入库单",
      stockOut: "出库单",
      returnOrder: "退货单",
      lossOrder: "报损单",
      overflowOrder: "报溢单",
      purchaseOrder: "采购订单",
      stockCheck: "盘点单",
      requisition: "请领单",
    },
    changeType: {
      stockIn: "入库",
      stockOut: "出库",
      returnOrder: "退货",
      lossOrder: "报损",
      overflowOrder: "报溢",
      stockCheck: "盘点",
      inventoryOpening: "期初库存",
      opening: "期初库存",
      purchase: "采购",
      requisition: "请领",
    },
    category: {
      manual: "手工",
      purchase: "采购",
      requisition: "请领",
      stockIn: "入库",
      stockOut: "出库",
      fromPurchase: "参照采购",
      fromRequisition: "参照请领",
      fromStockIn: "参照入库",
      clone: "克隆创建",
      fromHistory: "参照历史",
    },
  };
  if (maps[field]?.[value] !== undefined) {
    return maps[field][value];
  }
  const normalizedMaps = {
    status: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      approvaling: "审核中",
      inapproval: "审核中",
      pendingapproval: "审核中",
      reviewing: "审核中",
      auditing: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      success: "成功",
      failed: "失败",
      cancelled: "已取消",
      canceled: "已取消",
      normal: "正常",
      warning: "预警",
      locked: "冻结",
    },
    movement: {
      stockin: "入库",
      inbound: "入库",
      stockout: "出库",
      outbound: "出库",
      returnorder: "退货",
      return: "退货",
      lossorder: "报损",
      loss: "报损",
      overfloworder: "报溢",
      overflow: "报溢",
      stockcheck: "盘点",
      check: "盘点",
      inventoryopening: "期初库存",
      opening: "期初库存",
      purchase: "采购",
      purchaseorder: "采购订单",
      requisition: "请领",
    },
    category: {
      manual: "手工",
      purchase: "采购",
      requisition: "请领",
      stockin: "入库",
      stockout: "出库",
      frompurchase: "参照采购",
      fromstockin: "参照入库",
      fromrequisition: "参照请领",
      clone: "克隆创建",
      fromhistory: "参照历史",
    },
  };
  if (["status", "documentStatus", "bizStatus", "auditStatus"].includes(field)) {
    return normalizedMaps.status[normalizedValue] || value;
  }
  if (["changeType", "orderType", "relatedOrderType", "stockMovementType"].includes(field)) {
    return normalizedMaps.movement[normalizedValue] || value;
  }
  if (field === "category") {
    return normalizedMaps.category[normalizedValue] || value;
  }
  if (/(time|date)$/i.test(field)) {
    return formatReportDateValue(value);
  }
  return value;
}

function normalizeReportTemplateContent(content = {}) {
  const pageConfig = content.pageConfig || {
    pageTitle: content.pageTitle,
    footerNote: content.footerNote,
    watermark: content.watermark,
  };
  if (content.version === 2 && content.layout) {
    return {
      pageConfig,
      layout: {
        header: Array.isArray(content.layout.header) ? content.layout.header : [],
        summary: Array.isArray(content.layout.summary) ? content.layout.summary : [],
        table: Array.isArray(content.layout.table) ? content.layout.table : [],
        footer: Array.isArray(content.layout.footer) ? content.layout.footer : [],
      },
    };
  }
  const legacyBlocks = Array.isArray(content.blocks) ? content.blocks : [];
  return {
    pageConfig,
    layout: {
      header: legacyBlocks.filter((item) => ["title", "dateRange"].includes(item.key)),
      summary: legacyBlocks.filter((item) => ["summary", "operator"].includes(item.key)),
      table: legacyBlocks.filter((item) => !["title", "dateRange", "summary", "operator", "remark"].includes(item.key)),
      footer: legacyBlocks.filter((item) => item.key === "remark"),
    },
  };
}

function previewFieldValue(block, data, payload) {
  const filters = payload.filters || {};
  const fieldKey = block.fieldKey || (String(block.key || "").startsWith("field:") ? String(block.key).slice(6) : "");
  if (fieldKey) {
    const sampleRow = data.rows?.[0] || {};
    return previewValueLabel(fieldKey, sampleRow[fieldKey]);
  }
  if (block.key === "title") return reportPrintTitle(data.reportType);
  if (block.key === "dateRange") return `${filters.startDate || "-"} ~ ${filters.endDate || "-"}`;
  if (block.key === "summary") return `共 ${data.summary?.totalRows ?? data.rows.length} 行`;
  if (block.key === "operator") return payload.operator || payload.userId || "admin";
  if (block.key === "remark") return block.content || block.label || "当前预览基于现有模板配置生成。";
  if (block.key === "logo") return block.content || "Logo / 图片";
  if (block.key === "pageNumber") return block.content || "第 1 页 / 共 1 页";
  if (block.key === "customText") return block.content || block.label || "自定义文本";
  return block.content || block.label || block.key || "-";
}

function buildReportPreviewRows(data, limit = Number.POSITIVE_INFINITY) {
  const [primaryColumn, secondaryColumn, amountColumn] = data.columns || [];
  return limitPrintRows(data.rows || [], limit).map((row, index) => ({
    key: row.orderNo || row.materialCode || `row-${index + 1}`,
    primary:
      (primaryColumn?.key ? previewValueLabel(primaryColumn.key, row?.[primaryColumn.key]) : null) ||
      row?.orderNo ||
      row?.materialName ||
      `第 ${index + 1} 行`,
    secondary:
      (secondaryColumn?.key
        ? previewValueLabel(secondaryColumn.key, row?.[secondaryColumn.key])
        : previewValueLabel("status", row?.status ?? row?.orderType)) || "-",
    amount:
      (amountColumn?.key
        ? previewValueLabel(amountColumn.key, row?.[amountColumn.key])
        : previewValueLabel("amount", row?.amount ?? row?.totalAmount ?? row?.quantity)) || "-",
  }));
}

function limitPrintRows(rows = [], limit = 8) {
  return Number.isFinite(limit) ? rows.slice(0, limit) : rows;
}

function printColumnLabel(data = {}, column = {}) {
  if (data.reportType === "finance-stockout" && column.key === "category") return "分类";
  return column.label || column.key;
}

function buildPreviewTable(data, tableBlocks = [], limit = 8, columnLimit = 5) {
  const columnsByKey = new Map((data.columns || []).map((column) => [column.key, column]));
  const hasConfiguredTableBlocks = tableBlocks.some((block) => !block.hidden);
  const selectedColumns = tableBlocks
    .filter((block) => !block.hidden)
    .map((block) => {
      const fieldKey = block.fieldKey || (String(block.key || "").startsWith("field:") ? String(block.key).slice(6) : "");
      const column = columnsByKey.get(fieldKey);
      return column
        ? { ...column, label: block.label || column.label || column.key }
        : null;
    })
    .filter(Boolean);
  const sourceColumns = selectedColumns.length ? selectedColumns : hasConfiguredTableBlocks ? [] : (data.columns || []);
  const columns = Number.isFinite(columnLimit) ? sourceColumns.slice(0, columnLimit) : sourceColumns;
  const rows = limitPrintRows(data.rows || [], limit).map((row, index) => ({
    key: reportExportRowKey(row, index, data.reportType),
    cells: columns.map((column) => {
      const value = row?.[column.key];
      return String(previewValueLabel(column.key, value));
    }),
  }));
  return {
    columns: columns.map((column) => printColumnLabel(data, column)),
    rows,
  };
}

function buildReportPrintDocument(data, payload, template, normalized, preview) {
  return {
    title: normalized.pageConfig?.pageTitle || `${reportPrintTitle(data.reportType)}打印文档`,
    subtitle: `${reportPrintTitle(data.reportType)}完整打印文档`,
    templateName: payload.templateName || template?.templateName || "系统默认模板",
    generatedAt: preview.generatedAt,
    paperSize: preview.paperSize,
    orientation: preview.orientation,
    margin: preview.margin,
    fields: preview.fields,
    footer: preview.footer,
    watermark: preview.watermark,
    table: buildPreviewTable(data, normalized.layout.table, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY),
    summary: {
      ...(data.summary || {}),
      totalRows: data.summary?.totalRows ?? (data.rows || []).length,
      generatedAt: data.summary?.generatedAt || preview.generatedAt,
    },
  };
}

function buildReportPreview(data, payload, template) {
  const normalized = normalizeReportTemplateContent(payload.templateContent || template?.content || {});
  const pageTitle = normalized.pageConfig?.pageTitle || `${reportPrintTitle(data.reportType)}打印预览`;
  const fields = [...normalized.layout.header, ...normalized.layout.summary, ...normalized.layout.footer]
    .filter((block) => !block.hidden)
    .map((block) => ({
      label: block.label || block.key || "Field",
      value: previewFieldValue(block, data, payload),
      align: block.align || "left",
      fontSize: Number(block.fontSize || 14),
      bold: Boolean(block.bold),
      italic: Boolean(block.italic),
      color: block.color || "",
      width: block.width || null,
      height: block.height || null,
    }));

  return {
    title: pageTitle,
    subtitle: `${reportPrintTitle(data.reportType)}打印版式预览`,
    templateName: payload.templateName || template?.templateName || "系统默认模板",
    generatedAt: nowISO(),
    paperSize: payload.paperSize || "A4",
    orientation: payload.orientation || "portrait",
    margin: payload.margin || "normal",
    primaryLabel: data.columns?.[0]?.label || "内容",
    amountLabel: data.columns?.[2]?.label || data.columns?.[1]?.label || "摘要",
    fields,
    rows: buildReportPreviewRows(data, Number.POSITIVE_INFINITY),
    footer: normalized.pageConfig?.footerNote || "当前为打印预览，可继续打印或返回调整模板。",
    watermark: normalized.pageConfig?.watermark || "",
    table: buildPreviewTable(data, normalized.layout.table, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY),
    columns: data.columns,
    summary: data.summary,
  };
}

export async function queryReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const userId = reportUserId(payload);
  const operator = reportOperator(payload);
  const prefKey = `${userId}::${data.reportType}`;
  db.reportPreferences[prefKey] = {
    reportType: data.reportType,
    filters: data.filters,
    updateTime: nowISO()
  };
  await saveDirectReportPreference(userId, data.reportType, data.filters);
  logReportAction(db, "query", data.reportType, {
    filters: data.filters,
    operator,
    ipAddress: payload.ipAddress,
    operateResult: "success",
  });
  await saveDirectReportLog("query", data.reportType, {
    filters: data.filters,
    operator,
    ipAddress: payload.ipAddress,
    operateResult: "success",
  });
  await writeDb(db);
  return data;
}

export async function exportReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const format = normalizeExportFormat(payload.format);
  const operator = reportOperator(payload);
  assertReportExportAllowed(operator);
  const file = buildReportExportFile(data, { ...payload, format });
  const detail = {
    format,
    scope: payload.scope || "all",
    fileName: file.fileName,
    rowCount: file.rowCount,
    filters: data.filters,
    operator,
    ipAddress: payload.ipAddress,
    operateResult: "success",
  };
  logReportAction(db, "export", data.reportType, detail);
  await saveDirectReportLog("export", data.reportType, {
    ...detail,
  });
  await writeDb(db);
  return file;
}

async function buildReportPrintResult(payload = {}, { logPrintAction = true } = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const scopedRows = resolveReportExportRows(data, payload);
  const scopedData = {
    ...data,
    rows: scopedRows,
    summary: summarizeReport(scopedRows, data.columns || []),
  };
  const directTemplates = await listDirectModuleTemplates("report-center");
  const allTemplates = directTemplates || (db.templates["report-center"] || []).filter((item) => item.deleteFlag !== 1);
  const templates = reportTemplatesForType(allTemplates, data.reportType);
  const template = payload.useSystemDefault
    ? null
    : templates.find((item) => Number(item.id) === Number(payload.templateId)) || templates.find((item) => item.isDefault === 1) || null;
  const preview = buildReportPreview(scopedData, payload, template);
  const normalizedTemplate = normalizeReportTemplateContent(payload.templateContent || template?.content || {});
  const printDocument = buildReportPrintDocument(scopedData, payload, template, normalizedTemplate, preview);
  if (logPrintAction) {
    const operator = reportOperator(payload);
    logReportAction(db, "print", data.reportType, {
      templateId: template?.id || null,
      operator,
      filters: data.filters,
      ipAddress: payload.ipAddress,
      operateResult: "success",
    });
    await saveDirectReportLog("print", data.reportType, {
      templateId: template?.id || null,
      filters: data.filters,
      operator,
      ipAddress: payload.ipAddress,
      operateResult: "success",
    });
    await writeDb(db);
  }
  return {
    reportType: data.reportType,
    printedAt: nowISO(),
    template,
    preview,
    printDocument,
  };
}

export async function previewReport(payload = {}) {
  return buildReportPrintResult(payload, { logPrintAction: false });
}

export async function printReport(payload = {}) {
  return buildReportPrintResult(payload, { logPrintAction: true });
}

function parseReportLogTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function filterReportLogsByQuery(logs, query = {}) {
  const operator = String(query.operator || "").trim().toLowerCase();
  const startTime = query.startTime ? parseReportLogTime(query.startTime) : null;
  const endTime = query.endTime ? parseReportLogTime(query.endTime) : null;

  return logs.filter((log) => {
    if (query.reportType && log.reportType !== query.reportType) return false;
    if (query.action && log.action !== query.action) return false;
    if (operator && !String(log.operateUser || log.operator || "").toLowerCase().includes(operator)) {
      return false;
    }
    const operateTime = parseReportLogTime(log.operateTime);
    if (startTime && operateTime && operateTime < startTime) return false;
    if (endTime && operateTime && operateTime > endTime) return false;
    return true;
  });
}

export async function getReportLogs(query = {}) {
  const directLogs = await listDirectReportLogs(query);
  if (directLogs.length) return filterReportLogsByQuery(directLogs, query);
  const db = await readDb();
  let logs = filterReportLogsByQuery([...db.reportLogs], query);
  return logs.sort((a, b) => String(b.operateTime).localeCompare(String(a.operateTime)));
}

export async function getReportPreference(userId = "default", reportType = "inventory-current") {
  const direct = await getDirectReportPreference(userId, reportType);
  if (direct) return direct;
  const db = await readDb();
  return db.reportPreferences[`${userId}::${reportType}`] || null;
}

export async function warehouseOneClickCheck() {
  const db = await readDb();
  const watched = ["stock-in-orders", "stock-out-orders", "loss-orders", "overflow-orders", "return-orders"];
  const pending = [];

  for (const key of watched) {
    const records = (db.records[key] || []).filter((it) => it.deleteFlag !== 1 && it.bizStatus !== "approved");
    if (records.length) pending.push({ moduleKey: key, pendingCount: records.length });
  }

  return {
    checkedAt: nowISO(),
    canClose: pending.length === 0,
    pending
  };
}

export async function stockWarningScan() {
  const db = await readDb();
  const configs = db.records["warehouse-operations"] || [];
  const warnings = [];

  for (const c of configs.filter((it) => it.deleteFlag !== 1 && it.warningEnabled === 1)) {
    const current = Number(c.currentStock || 0);
    const min = Number(c.minStock || 0);
    const max = Number(c.maxStock || 0);
    if (current < min || current > max) {
      warnings.push({
        id: nextId(warnings),
        moduleKey: "warehouse-operations",
        warehouseCode: c.warehouseCode || "WH-001",
        materialCode: c.materialCode || "MAT-001",
        warningType: current < min ? "库存不足" : "库存超额",
        currentStock: current,
        warningTime: nowISO(),
        warningStatus: "未处理"
      });
    }
  }

  db.records["stock-warning-records"] = warnings;
  await writeDb(db);
  return {
    total: warnings.length,
    warnings
  };
}

export async function runSpecialOperation(moduleKey, operation, payload = {}) {
  ensureModule(moduleKey);

  if (operation === "import" && hasDirectModule(moduleKey)) {
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    const created = [];
    for (const row of rows) {
      created.push(await createDirectModuleRecord(moduleKey, row));
    }
    return { operation, count: created.length, created };
  }

  if (operation === "clone" && moduleKey === "material-master") {
    const sourceIds = Array.isArray(payload.sourceIds) ? payload.sourceIds : [payload.sourceId];
    const normalizedSourceIds = sourceIds.filter((id) => id !== undefined && id !== null && id !== "");
    if (!normalizedSourceIds.length) throw new HttpError(400, "Please select records to clone");

    const cloned = [];
    for (const sourceId of normalizedSourceIds) {
      const source = await getDirectModuleRecord(moduleKey, sourceId);
      if (!source) throw new HttpError(404, "Source record not found");
      cloned.push(await createDirectModuleRecord(moduleKey, {
        code: buildCloneCode(source.code, moduleKey, source.id),
        name: `${source.name || "物资"}-克隆`,
        status: source.status ?? 1,
        specification: source.raw?.specification || "",
        unit: source.raw?.unit || "",
        packageUnit: source.raw?.package_unit || "",
        packageDescription: source.raw?.package_description || "",
        brand: source.raw?.brand || "",
        categoryId: source.raw?.category_id ?? null,
        referencePrice: source.raw?.reference_price ?? 0,
        manufacturerCode: source.raw?.manufacturer_code || "",
        supplierCode: source.raw?.supplier_code || "",
        remark: source.raw?.remark || "",
      }));
    }
    return { operation, count: cloned.length, cloned: cloned.length === 1 ? cloned[0] : cloned };
  }

  if (operation === "batch-generate-periods" && moduleKey === "accounting-periods") {
    const fallbackYear = new Date().getFullYear();
    const startYear = normalizeBatchYear(payload.startYear ?? payload.year ?? fallbackYear, "起始年份");
    const endYear = normalizeBatchYear(payload.endYear ?? payload.year ?? startYear, "结束年份");
    const periodType = String(payload.periodType || "月度").trim();
    if (!["月度", "季度"].includes(periodType)) {
      throw new HttpError(400, "期间类型仅支持月度或季度");
    }
    if (endYear < startYear) {
      throw new HttpError(400, "结束年份不能早于起始年份");
    }
    if (endYear - startYear + 1 > 10) {
      throw new HttpError(400, "批量生成范围不能超过 10 年");
    }
    const generated = [];
    const skipped = [];
    const existing = await listRecords(moduleKey, { page: 1, pageSize: 100000 });
    const existingCodes = new Set((existing.data || []).map((item) => item.code));
    for (const period of buildAccountingPeriodRows(startYear, endYear, periodType)) {
      if (existingCodes.has(period.code)) {
        skipped.push(period.code);
        continue;
      }
      generated.push(
        await createDirectModuleRecord(moduleKey, {
          code: period.code,
          startDate: period.startDate,
          endDate: period.endDate,
          status: 0,
          bizStatus: periodType,
          remark: `系统批量生成${periodType}期间 ${period.code}`,
        })
      );
    }
    return { operation, startYear, endYear, periodType, count: generated.length, generated, skipped };
  }

  if (operation === "preview-code" && moduleKey === "document-number-rules") {
    return { operation, preview: buildDocumentRulePreview(payload) };
  }

  const db = await readDb();

  if (operation === "import") {
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    const created = [];
    for (const row of rows) {
      const bucket = db.records[moduleKey] || [];
      const id = nextId(bucket);
      const item = {
        id,
        code: row.code || `${codePrefix(moduleKey)}${String(id).padStart(4, "0")}`,
        name: row.name || `${moduleKey}-${id}`,
        ...row,
        status: row.status ?? 1,
        bizStatus: row.bizStatus || "draft",
        deleteFlag: 0,
        createTime: nowISO(),
        updateTime: nowISO()
      };
      bucket.push(item);
      db.records[moduleKey] = bucket;
      created.push(item);
    }
    await writeDb(db);
    return { operation, count: created.length, created };
  }

  if (operation === "clone") {
    const source = (db.records[moduleKey] || []).find((it) => Number(it.id) === Number(payload.sourceId) && it.deleteFlag !== 1);
    if (!source) throw new HttpError(404, "Source record not found");
    const bucket = db.records[moduleKey] || [];
    const id = nextId(bucket);
    const cloned = {
      ...source,
      id,
      code: buildCloneCode(source.code, moduleKey, id),
      name: `${source.name}-克隆`,
      bizStatus: "draft",
      createTime: nowISO(),
      updateTime: nowISO()
    };
    bucket.push(cloned);
    db.records[moduleKey] = bucket;
    await writeDb(db);
    return { operation, cloned };
  }

  if (operation === "monthly-action" && moduleKey === "warehouse-operations") {
    const action = payload.action || "preClose";
    const id = payload.id ? Number(payload.id) : nextId(db.records[moduleKey] || []);
    const bucket = db.records[moduleKey] || [];
    const existing = bucket.find((it) => Number(it.id) === id && it.deleteFlag !== 1);
    const stateMap = {
      preClose: "预月结",
      close: "月结",
      reverseClose: "反月结",
      tempSeal: "暂封"
    };
    const nextState = stateMap[action] || action;
    if (existing) {
      existing.monthState = nextState;
      existing.bizStatus = "approved";
      existing.updateTime = nowISO();
    } else {
      bucket.push({
        id,
        code: payload.code || `${codePrefix(moduleKey)}${String(id).padStart(4, "0")}`,
        name: payload.name || `库房月结-${id}`,
        monthState: nextState,
        warehouseCode: payload.warehouseCode || "WH-001",
        warningEnabled: payload.warningEnabled ?? 1,
        minStock: payload.minStock ?? 0,
        maxStock: payload.maxStock ?? 100,
        currentStock: payload.currentStock ?? 50,
        status: 1,
        bizStatus: "approved",
        deleteFlag: 0,
        createTime: nowISO(),
        updateTime: nowISO()
      });
    }
    db.records[moduleKey] = bucket;
    await writeDb(db);
    return { operation, action: nextState, success: true };
  }

  throw new HttpError(400, `Unsupported operation '${operation}' for module '${moduleKey}'`);
}
