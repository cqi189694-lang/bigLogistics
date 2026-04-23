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
    operateUser: detail?.operator || "admin"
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
  const warehouses = Array.isArray(filters.warehouse)
    ? filters.warehouse
    : filters.warehouse
      ? [filters.warehouse]
      : [];
  const materials = Array.isArray(filters.material)
    ? filters.material
    : filters.material
      ? [filters.material]
      : [];
  const normalizedWarehouses = warehouses
    .map((item) => String(item || "").trim().toLowerCase())
    .filter(Boolean);
  const normalizedMaterials = materials
    .map((item) => String(item || "").trim().toLowerCase())
    .filter(Boolean);
  return items.filter((item) => {
    const text = JSON.stringify(item).toLowerCase();
    if (normalizedWarehouses.length && !normalizedWarehouses.some((keyword) => text.includes(keyword))) {
      return false;
    }
    if (normalizedMaterials.length && !normalizedMaterials.some((keyword) => text.includes(keyword))) {
      return false;
    }
    return true;
  });
}

function normalizeReportFilterText(value) {
  return String(value || "").trim().toLowerCase();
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

function matchesMaterialInventoryStatus(item, expected) {
  if (!expected) return true;
  if (expected === "locked") return Number(item.enabled) !== 1;
  if (expected === "warning") return Number(item.stockQty || 0) <= 0;
  if (expected === "normal") return Number(item.enabled) === 1 && Number(item.stockQty || 0) > 0;
  return true;
}

function buildMaterialCodeSet(materials, filters = {}) {
  const materialCategory = normalizeReportFilterText(filters.materialCategory);
  const inventoryStatus = normalizeReportFilterText(filters.inventoryStatus);
  if (!materialCategory && !inventoryStatus) return null;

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
    return matchesMaterialInventoryStatus(item, inventoryStatus);
  });

  return new Set(
    rows
      .map((item) => String(item.code || item.materialCode || ""))
      .filter(Boolean)
  );
}

function filterReportItems(items, filters = {}, options = {}) {
  const documentStatus = normalizeReportFilterText(filters.documentStatus);
  const userId = normalizeReportFilterText(filters.userId);
  const stockMovementType = normalizeReportFilterText(filters.stockMovementType);
  const invoiceType = normalizeReportFilterText(filters.invoiceType);
  const temporaryStatus = normalizeReportFilterText(filters.temporaryStatus);
  const materialCodeSet = options.materialCodeSet || null;
  const defaultMovementType = normalizeReportFilterText(options.defaultMovementType);

  return items.filter((item) => {
    const status = normalizeReportFilterText(item.status);
    const itemText = JSON.stringify(item).toLowerCase();
    const itemMovementTypes = [
      defaultMovementType,
      normalizeReportFilterText(item.changeType),
      normalizeReportFilterText(item.relatedOrderType),
      normalizeReportFilterText(item.orderType),
      normalizeReportFilterText(item.moduleKey),
    ].filter(Boolean);
    const itemMaterialCodes = collectMaterialCodes(item);

    if (documentStatus && status && status !== documentStatus) return false;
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
      { key: "month", label: "月份" },
      { key: "materialCode", label: "物资编码" },
      { key: "materialName", label: "物资名称" },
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
      { key: "month", label: "月份" },
      { key: "category", label: keyLabel },
      { key: "orderCount", label: "单据数" },
      { key: "totalQuantity", label: "总数量" },
      { key: "totalAmount", label: "总金额" }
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
      { key: "code", label: "物资编码" },
      { key: "name", label: "物资名称" },
      { key: "specification", label: "规格型号" },
      { key: "unit", label: "单位" },
      { key: "stockQty", label: "现存量" },
      { key: "stockAmount", label: "现存金额" }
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
      { key: "operateTime", label: "操作时间" },
      { key: "materialCode", label: "物资编码" },
      { key: "materialName", label: "物资名称" },
      { key: "changeType", label: "变动类型" },
      { key: "changeQuantity", label: "变动数量" },
      { key: "changeAmount", label: "变动金额" },
      { key: "relatedOrderType", label: "关联单据类型" },
      { key: "relatedOrderId", label: "关联单据号" }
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
  const materialCodeSet = buildMaterialCodeSet(business.materials || [], filters);
  const materials = filterReportItems(filterByKeyword(business.materials || [], filters), filters, {
    materialCodeSet,
  });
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
    dataset = buildPsiMonthly(stockIns, stockOuts, materials, range);
  } else if (reportType === "finance-stockin") {
    dataset = buildHeaderSummary(filterByTime(stockIns, "inboundTime", range), "inboundTime", "入库方式");
  } else if (reportType === "finance-stockout") {
    dataset = buildHeaderSummary(filterByTime(stockOuts, "outboundTime", range), "outboundTime", "出库方式");
  } else if (reportType === "finance-temporary") {
    dataset = {
      columns: [
        { key: "month", label: "月份" },
        { key: "pendingPurchaseAmount", label: "待入账采购金额" },
        { key: "pendingStockInAmount", label: "待入账入库金额" }
      ],
      rows: [
        {
          month: (range.startDate || todayText()).slice(0, 7),
          pendingPurchaseAmount: purchaseOrders.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0),
          pendingStockInAmount: stockIns.filter((item) => item.status !== "approved").reduce((sum, item) => sum + Number(item.totalAmount || 0), 0)
        }
      ]
    };
  } else if (reportType === "finance-invoice") {
    dataset = {
      columns: [
        { key: "source", label: "来源" },
        { key: "orderCount", label: "单据数" },
        { key: "totalAmount", label: "总金额" }
      ],
      rows: [
        { source: "purchaseOrders", orderCount: purchaseOrders.length, totalAmount: purchaseOrders.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) },
        { source: "returnOrders", orderCount: returnOrders.length, totalAmount: returnOrders.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0) }
      ]
    };
  } else if (reportType === "inventory-current") {
    dataset = buildCurrentInventory(materials);
  } else if (reportType === "inventory-ledger") {
    dataset = buildInventoryLedger(logs, materials, range);
  } else if (reportType === "inventory-flow") {
    dataset = {
      columns: [
        { key: "operateTime", label: "操作时间" },
        { key: "changeType", label: "业务类型" },
        { key: "materialCode", label: "物资编码" },
        { key: "changeQuantity", label: "数量" },
        { key: "changeAmount", label: "金额" }
      ],
      rows: buildInventoryLedger(logs, materials, range).rows
    };
  } else if (reportType === "inventory-detail") {
    dataset = {
      columns: [
        { key: "orderNo", label: "单据号" },
        { key: "orderType", label: "单据类型" },
        { key: "operateDate", label: "业务日期" },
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

function reportPrintTitle(reportType) {
  return prdModules.find((item) => item.key === reportType)?.name || reportType || "Report";
}

function previewValueLabel(field, value) {
  if (value === undefined || value === null || value === "") return "-";
  const maps = {
    source: {
      purchaseOrders: "采购订单",
      returnOrders: "退货单",
    },
    status: {
      approved: "已审核",
      submitted: "已提交",
      draft: "草稿",
      rejected: "已驳回",
      normal: "正常",
      warning: "预警",
      locked: "冻结",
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
    },
    changeType: {
      stockIn: "入库",
      stockOut: "出库",
      returnOrder: "退货",
      lossOrder: "报损",
      overflowOrder: "报溢",
    },
    category: {
      manual: "手工",
      purchase: "采购",
      requisition: "请领",
    },
  };
  if (maps[field]?.[value] !== undefined) {
    return maps[field][value];
  }
  if (/(time|date)$/i.test(field)) {
    return String(value).replace("T", " ").replace("Z", "");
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
  if (block.key === "title") return reportPrintTitle(data.reportType);
  if (block.key === "dateRange") return `${filters.startDate || "-"} ~ ${filters.endDate || "-"}`;
  if (block.key === "summary") return `共 ${data.summary?.totalRows ?? data.rows.length} 行`;
  if (block.key === "operator") return payload.operator || payload.userId || "admin";
  if (block.key === "remark") return "当前预览基于现有模板配置生成。";
  return block.label || block.key || "-";
}

function buildReportPreviewRows(data) {
  const [primaryColumn, secondaryColumn, amountColumn] = data.columns || [];
  return (data.rows || []).slice(0, 8).map((row, index) => ({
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

function buildPreviewTable(data) {
  const columns = (data.columns || []).slice(0, 5);
  const rows = (data.rows || []).slice(0, 8).map((row, index) => ({
    key: row.orderNo || row.materialCode || `preview-${index + 1}`,
    cells: columns.map((column) => {
      const value = row?.[column.key];
      return String(previewValueLabel(column.key, value));
    }),
  }));
  return {
    columns: columns.map((column) => column.label || column.key),
    rows,
  };
}

function buildReportPreview(data, payload, template) {
  const normalized = normalizeReportTemplateContent(payload.templateContent || template?.content || {});
  const pageTitle = normalized.pageConfig?.pageTitle || `${reportPrintTitle(data.reportType)}打印预览`;
  const fields = [...normalized.layout.header, ...normalized.layout.summary, ...normalized.layout.footer]
    .slice(0, 6)
    .map((block) => ({
      label: block.label || block.key || "Field",
      value: previewFieldValue(block, data, payload),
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
    rows: buildReportPreviewRows(data),
    footer: normalized.pageConfig?.footerNote || "当前为打印预览，可继续打印或返回调整模板。",
    watermark: normalized.pageConfig?.watermark || "",
    table: buildPreviewTable(data),
    columns: data.columns,
    summary: data.summary,
  };
}

export async function queryReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const operator = payload.operator || payload.userId || "admin";
  const prefKey = `${payload.userId || "default"}::${data.reportType}`;
  db.reportPreferences[prefKey] = {
    reportType: data.reportType,
    filters: data.filters,
    updateTime: nowISO()
  };
  await saveDirectReportPreference(payload.userId || 0, data.reportType, data.filters);
  logReportAction(db, "query", data.reportType, { filters: data.filters, operator });
  await saveDirectReportLog("query", data.reportType, {
    filters: data.filters,
    operator,
  });
  await writeDb(db);
  return data;
}

export async function exportReport(payload = {}) {
  const db = await readDb();
  const data = await buildReportDataset(payload);
  const format = payload.format || "excel";
  const operator = payload.operator || payload.userId || "admin";
  logReportAction(db, "export", data.reportType, { format, operator, filters: data.filters });
  await saveDirectReportLog("export", data.reportType, {
    format,
    filters: data.filters,
    operator,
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
  const preview = buildReportPreview(data, payload, template);
  const operator = payload.operator || payload.userId || "admin";
  logReportAction(db, "print", data.reportType, { templateId: template?.id || null, operator, filters: data.filters });
  await saveDirectReportLog("print", data.reportType, {
    templateId: template?.id || null,
    filters: data.filters,
    operator,
  });
  await writeDb(db);
  return {
    reportType: data.reportType,
    printedAt: nowISO(),
    template,
    preview,
  };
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
    const skipped = [];
    const existing = await listRecords(moduleKey, { page: 1, pageSize: 1000 });
    const existingCodes = new Set((existing.data || []).map((item) => item.code));
    for (let month = 1; month <= 12; month += 1) {
      const periodCode = `${year}${String(month).padStart(2, "0")}`;
      if (existingCodes.has(periodCode)) {
        skipped.push(periodCode);
        continue;
      }
      const endDate = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      generated.push(
        await createDirectModuleRecord(moduleKey, {
          code: periodCode,
          startDate: `${year}-${String(month).padStart(2, "0")}-01`,
          endDate,
          status: 1,
          bizStatus: "generated",
          remark: `系统批量生成 ${periodCode}`,
        })
      );
    }
    return { operation, year, count: generated.length, generated, skipped };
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
