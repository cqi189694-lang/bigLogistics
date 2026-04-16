import { moduleKeySet, prdModules } from "../config/prdModules.js";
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
  if (direct) return direct;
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
  return tpl;
}

export async function updateTemplate(moduleKey, id, payload) {
  ensureModule(moduleKey);
  const direct = await updateDirectModuleTemplate(moduleKey, id, payload);
  if (direct) return direct;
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
  const result = await listRecords(moduleKey, query);
  return {
    moduleKey,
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
    operateUser: detail?.operator || "admin"
  });
}

function ensureDateRange(filters = {}) {
  const startDate = String(filters.startDate || "").trim();
  const endDate = String(filters.endDate || "").trim();
  if (!startDate || !endDate) return { startDate: "", endDate: "" };
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T23:59:59.999Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw new HttpError(400, "Please set a valid report date range");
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

function filterByKeyword(items, filters = {}) {
  const warehouse = String(filters.warehouse || "").trim().toLowerCase();
  const material = String(filters.material || "").trim().toLowerCase();
  return items.filter((item) => {
    const text = JSON.stringify(item).toLowerCase();
    if (warehouse && !text.includes(warehouse)) return false;
    if (material && !text.includes(material)) return false;
    return true;
  });
}

function toRowsFromMap(map, columns) {
  return Array.from(map.values()).map((row) => {
    const result = {};
    for (const column of columns) result[column.key] = row[column.key];
    return result;
  });
}

function buildPsiMonthly(stockIns, stockOuts, materials, range) {
  const bucket = new Map();
  for (const order of filterByTime(stockIns, "inboundTime", range)) {
    for (const line of order.lines || []) {
      const month = String(order.inboundTime || order.createTime || "").slice(0, 7);
      const key = `${month}::${line.materialCode}`;
      const current = bucket.get(key) || { month, materialCode: line.materialCode, materialName: line.materialName, stockInQty: 0, stockInAmount: 0, stockOutQty: 0, stockOutAmount: 0 };
      current.stockInQty += Number(line.quantity || 0);
      current.stockInAmount += Number(line.amount || 0);
      bucket.set(key, current);
    }
  }
  for (const order of filterByTime(stockOuts, "outboundTime", range)) {
    for (const line of order.lines || []) {
      const month = String(order.outboundTime || order.createTime || "").slice(0, 7);
      const key = `${month}::${line.materialCode}`;
      const current = bucket.get(key) || { month, materialCode: line.materialCode, materialName: line.materialName, stockInQty: 0, stockInAmount: 0, stockOutQty: 0, stockOutAmount: 0 };
      current.stockOutQty += Number(line.quantity || 0);
      current.stockOutAmount += Number(line.amount || 0);
      bucket.set(key, current);
    }
  }
  const rows = toRowsFromMap(bucket, [
    { key: "month" },
    { key: "materialCode" },
    { key: "materialName" },
    { key: "stockInQty" },
    { key: "stockInAmount" },
    { key: "stockOutQty" },
    { key: "stockOutAmount" }
  ]).map((row) => {
    const material = materials.find((item) => item.code === row.materialCode);
    return {
      ...row,
      endingQty: Number(material?.stockQty || 0),
      endingAmount: Number(material?.stockAmount || 0)
    };
  });
  return {
    columns: [
      { key: "month", label: "Month" },
      { key: "materialCode", label: "Material Code" },
      { key: "materialName", label: "Material Name" },
      { key: "stockInQty", label: "Stock-In Qty" },
      { key: "stockInAmount", label: "Stock-In Amount" },
      { key: "stockOutQty", label: "Stock-Out Qty" },
      { key: "stockOutAmount", label: "Stock-Out Amount" },
      { key: "endingQty", label: "Ending Qty" },
      { key: "endingAmount", label: "Ending Amount" }
    ],
    rows
  };
}

function buildHeaderSummary(items, dateField, keyLabel) {
  const map = new Map();
  for (const order of items) {
    const month = String(order[dateField] || order.createTime || "").slice(0, 7);
    const key = `${month}::${order.mode || "manual"}`;
    const current = map.get(key) || { month, category: order.mode || "manual", orderCount: 0, totalQuantity: 0, totalAmount: 0 };
    current.orderCount += 1;
    current.totalQuantity += Number(order.totalQuantity || 0);
    current.totalAmount += Number(order.totalAmount || 0);
    map.set(key, current);
  }
  return {
    columns: [
      { key: "month", label: "Month" },
      { key: "category", label: keyLabel },
      { key: "orderCount", label: "Order Count" },
      { key: "totalQuantity", label: "Total Qty" },
      { key: "totalAmount", label: "Total Amount" }
    ],
    rows: toRowsFromMap(map, [
      { key: "month" },
      { key: "category" },
      { key: "orderCount" },
      { key: "totalQuantity" },
      { key: "totalAmount" }
    ])
  };
}

function buildCurrentInventory(materials) {
  return {
    columns: [
      { key: "code", label: "Material Code" },
      { key: "name", label: "Material Name" },
      { key: "specification", label: "Specification" },
      { key: "unit", label: "Unit" },
      { key: "stockQty", label: "Current Qty" },
      { key: "stockAmount", label: "Current Amount" }
    ],
    rows: materials.map((item) => ({
      code: item.code,
      name: item.name,
      specification: item.specification,
      unit: item.unit,
      stockQty: item.stockQty,
      stockAmount: item.stockAmount
    }))
  };
}

function buildInventoryLedger(changeLogs, materials, range) {
  const materialNameMap = new Map(materials.map((item) => [item.code, item.name]));
  return {
    columns: [
      { key: "operateTime", label: "Operate Time" },
      { key: "materialCode", label: "Material Code" },
      { key: "materialName", label: "Material Name" },
      { key: "changeType", label: "Change Type" },
      { key: "changeQuantity", label: "Change Qty" },
      { key: "changeAmount", label: "Change Amount" },
      { key: "relatedOrderType", label: "Order Type" },
      { key: "relatedOrderId", label: "Order ID" }
    ],
    rows: filterByTime(changeLogs, "operateTime", range).map((item) => ({
      operateTime: item.operateTime,
      materialCode: item.materialCode,
      materialName: materialNameMap.get(item.materialCode) || item.materialCode,
      changeType: item.changeType,
      changeQuantity: item.changeQuantity,
      changeAmount: item.changeAmount,
      relatedOrderType: item.relatedOrderType,
      relatedOrderId: item.relatedOrderId
    }))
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
  const filters = payload.filters || {};
  const range = ensureDateRange(filters);
  const business = await readBusinessDb();
  const approvedStockIn = filterByKeyword((business.stockIns || []).filter((item) => item.deleteFlag !== 1 && item.status === "approved"), filters);
  const approvedStockOut = filterByKeyword((business.stockOuts || []).filter((item) => item.deleteFlag !== 1 && item.status === "approved"), filters);
  const approvedPurchase = filterByKeyword((business.purchaseOrders || []).filter((item) => item.deleteFlag !== 1), filters);
  const approvedReturns = filterByKeyword((business.returnOrders || []).filter((item) => item.deleteFlag !== 1), filters);
  const approvedLoss = filterByKeyword((business.lossOrders || []).filter((item) => item.deleteFlag !== 1), filters);
  const approvedOverflow = filterByKeyword((business.overflowOrders || []).filter((item) => item.deleteFlag !== 1), filters);
  const materials = filterByKeyword(business.materials || [], filters);
  const logs = filterByKeyword(business.inventoryChangeLogs || [], filters);

  let dataset;
  if (reportType === "finance-psi") {
    dataset = buildPsiMonthly(approvedStockIn, approvedStockOut, materials, range);
  } else if (reportType === "finance-stockin") {
    dataset = buildHeaderSummary(filterByTime(approvedStockIn, "inboundTime", range), "inboundTime", "Inbound Mode");
  } else if (reportType === "finance-stockout") {
    dataset = buildHeaderSummary(filterByTime(approvedStockOut, "outboundTime", range), "outboundTime", "Outbound Mode");
  } else if (reportType === "finance-temporary") {
    dataset = {
      columns: [
        { key: "month", label: "Month" },
        { key: "pendingPurchaseAmount", label: "Pending Purchase Amount" },
        { key: "pendingStockInAmount", label: "Pending Stock-In Amount" }
      ],
      rows: [
        {
          month: (range.startDate || todayText()).slice(0, 7),
          pendingPurchaseAmount: approvedPurchase.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0),
          pendingStockInAmount: approvedStockIn.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0)
        }
      ]
    };
  } else if (reportType === "finance-invoice") {
    dataset = {
      columns: [
        { key: "source", label: "Source" },
        { key: "orderCount", label: "Order Count" },
        { key: "totalAmount", label: "Total Amount" }
      ],
      rows: [
        { source: "purchaseOrders", orderCount: approvedPurchase.length, totalAmount: approvedPurchase.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) },
        { source: "returnOrders", orderCount: approvedReturns.length, totalAmount: approvedReturns.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) }
      ]
    };
  } else if (reportType === "inventory-current") {
    dataset = buildCurrentInventory(materials);
  } else if (reportType === "inventory-ledger") {
    dataset = buildInventoryLedger(logs, materials, range);
  } else if (reportType === "inventory-flow") {
    dataset = {
      columns: [
        { key: "operateTime", label: "Operate Time" },
        { key: "changeType", label: "Business Type" },
        { key: "materialCode", label: "Material Code" },
        { key: "changeQuantity", label: "Qty" },
        { key: "changeAmount", label: "Amount" }
      ],
      rows: buildInventoryLedger(logs, materials, range).rows
    };
  } else if (reportType === "inventory-detail") {
    dataset = {
      columns: [
        { key: "orderNo", label: "Order No" },
        { key: "orderType", label: "Order Type" },
        { key: "operateDate", label: "Operate Date" },
        { key: "materialCode", label: "Material Code" },
        { key: "materialName", label: "Material Name" },
        { key: "quantity", label: "Qty" },
        { key: "unitPrice", label: "Unit Price" },
        { key: "amount", label: "Amount" }
      ],
      rows: [
        ...buildOrderDetailRows(approvedStockIn, "inboundTime", "stockIn", range),
        ...buildOrderDetailRows(approvedStockOut, "outboundTime", "stockOut", range),
        ...buildOrderDetailRows(approvedReturns, "returnDate", "returnOrder", range),
        ...buildOrderDetailRows(approvedLoss, "lossDate", "lossOrder", range),
        ...buildOrderDetailRows(approvedOverflow, "overflowDate", "overflowOrder", range)
      ]
    };
  } else if (reportType === "inventory-purchase-ledger") {
    dataset = {
      columns: [
        { key: "orderNo", label: "Purchase No" },
        { key: "purchaseDept", label: "Purchase Dept" },
        { key: "purchaseUser", label: "Purchase User" },
        { key: "supplierCode", label: "Supplier" },
        { key: "arrivalDeadline", label: "Arrival Deadline" },
        { key: "status", label: "Status" },
        { key: "totalQuantity", label: "Qty" },
        { key: "totalAmount", label: "Amount" }
      ],
      rows: filterByTime(approvedPurchase, "arrivalDeadline", range).map((item) => ({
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

  dataset.rows = filterByKeyword(dataset.rows || [], filters);
  return {
    reportType,
    filters,
    columns: dataset.columns,
    rows: dataset.rows,
    summary: summarizeReport(dataset.rows, dataset.columns)
  };
}

function todayText() {
  return new Date().toISOString().slice(0, 10);
}

export async function queryReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const prefKey = `${payload.userId || "default"}::${data.reportType}`;
  db.reportPreferences[prefKey] = {
    reportType: data.reportType,
    filters: data.filters,
    updateTime: nowISO()
  };
  await saveDirectReportPreference(payload.userId || 0, data.reportType, data.filters);
  logReportAction(db, "query", data.reportType, { filters: data.filters, operator: payload.userId || "admin" });
  await saveDirectReportLog("query", data.reportType, {
    filters: data.filters,
    operator: payload.userId || "admin",
  });
  await writeDb(db);
  return data;
}

export async function exportReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const format = payload.format || "excel";
  logReportAction(db, "export", data.reportType, { format, operator: payload.userId || "admin", filters: data.filters });
  await saveDirectReportLog("export", data.reportType, {
    format,
    filters: data.filters,
    operator: payload.userId || "admin",
  });
  await writeDb(db);
  return {
    reportType: data.reportType,
    format,
    exportedAt: nowISO(),
    fileName: `${data.reportType}_${Date.now()}.${format === "pdf" ? "pdf" : "xlsx"}`,
    columns: data.columns,
    rows: data.rows,
    summary: data.summary
  };
}

export async function printReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const directTemplates = await listDirectModuleTemplates("report-center");
  const templates = directTemplates || (db.templates["report-center"] || []).filter((item) => item.deleteFlag !== 1);
  const template = templates.find((item) => Number(item.id) === Number(payload.templateId)) || templates.find((item) => item.isDefault === 1) || null;
  logReportAction(db, "print", data.reportType, { templateId: template?.id || null, operator: payload.userId || "admin", filters: data.filters });
  await saveDirectReportLog("print", data.reportType, {
    templateId: template?.id || null,
    filters: data.filters,
    operator: payload.userId || "admin",
  });
  await writeDb(db);
  return {
    reportType: data.reportType,
    printedAt: nowISO(),
    template,
    preview: {
      title: data.reportType,
      columns: data.columns,
      rows: data.rows.slice(0, 20),
      summary: data.summary
    }
  };
}

export async function getReportLogs(query = {}) {
  const directLogs = await listDirectReportLogs(query);
  if (directLogs.length) return directLogs;
  const db = await readDb();
  let logs = [...db.reportLogs];
  if (query.reportType) logs = logs.filter((l) => l.reportType === query.reportType);
  if (query.action) logs = logs.filter((l) => l.action === query.action);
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
    const source = await getDirectModuleRecord(moduleKey, payload.sourceId);
    if (!source) throw new HttpError(404, "Source record not found");
    const created = await createDirectModuleRecord(moduleKey, {
      code: `${source.code || codePrefix(moduleKey)}-CLONE-${Date.now()}`,
      name: `${source.name || "物资"}-克隆`,
      status: source.status ?? 1,
      specification: source.raw?.specification || "",
      unit: source.raw?.unit || "",
      categoryId: source.raw?.category_id ?? null,
      referencePrice: source.raw?.reference_price ?? 0,
      manufacturerCode: source.raw?.manufacturer_code || "",
      remark: source.raw?.remark || "",
    });
    return { operation, cloned: created };
  }

  if (operation === "batch-generate-periods" && moduleKey === "accounting-periods") {
    const year = Number(payload.year || new Date().getFullYear());
    const generated = [];
    for (let month = 1; month <= 12; month += 1) {
      const periodCode = `${year}${String(month).padStart(2, "0")}`;
      generated.push(
        await createDirectModuleRecord(moduleKey, {
          code: periodCode,
          startDate: `${year}-${String(month).padStart(2, "0")}-01`,
          endDate: `${year}-${String(month).padStart(2, "0")}-28`,
          status: 1,
          bizStatus: "generated",
          remark: `系统批量生成 ${periodCode}`,
        })
      );
    }
    return { operation, year, count: generated.length, generated };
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
      code: `${source.code || codePrefix(moduleKey)}-CLONE-${id}`,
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

  if (operation === "preview-code" && moduleKey === "document-number-rules") {
    const prefix = payload.prefix || "DOC";
    const serial = String(payload.serial || 1).padStart(4, "0");
    return { operation, preview: `${prefix}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${serial}` };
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
