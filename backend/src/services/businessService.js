import { HttpError } from "../utils/httpError.js";
import { nextId, readBusinessDb, writeBusinessDb } from "../repositories/businessRepository.js";
import {
  getBusinessLogsDirect,
  getBusinessOverviewDirect,
  getCurrentStockQty as getCurrentStockQtyDirect,
  listWarehouseStockMaterialsDirect,
  deleteWarningConfigDirect,
  deleteWarningRecordDirect,
  downloadMonthlyReportDirect,
  getMonthlyReportPreviewDirect,
  handleWarningRecordDirect,
  listCheckReportsDirect,
  listMonthlyRecordsDirect,
  listWarningConfigsDirect,
  listWarningRecordsDirect,
  runMonthlyActionDirect,
  runOneClickCheckDirect,
  runWarningScanDirect,
  saveWarningConfigDirect,
  syncOrderSnapshotToDb,
} from "./businessDirectService.js";
import {
  createGenericTemplate,
  listGenericTemplates,
  updateGenericTemplate,
} from "./genericTemplateService.js";
import { listUsersService } from "./adminService.js";
import { getWorkflow as getPersistedWorkflow, saveWorkflow as savePersistedWorkflow } from "./workflowService.js";

const STATUS_LABELS = {
  draft: "草稿",
  approving: "审核中",
  approved: "已审核",
  rejected: "驳回",
  cancelled: "已取消",
  completed: "已完成",
  inventorySyncError: "库存同步异常",
  countedPendingApproval: "盘点待审核",
};

const INVENTORY_COMPLETED_STATUSES = new Set(["approved", "completed", "success", "closed", "已审核", "已完成", "已关闭"]);

const MODULES = {
  purchase: { orderKey: "purchaseOrders", approvalKey: "purchaseApprovals", prefix: "CG" },
  requisition: { orderKey: "requisitions", approvalKey: "requisitionApprovals", prefix: "QL" },
  stockIn: { orderKey: "stockIns", approvalKey: "stockInApprovals", prefix: "RK" },
  stockOut: { orderKey: "stockOuts", approvalKey: "stockOutApprovals", prefix: "CK" },
  stockCheck: { orderKey: "stockChecks", approvalKey: "stockCheckApprovals", prefix: "PD" },
  returnOrder: { orderKey: "returnOrders", approvalKey: "returnApprovals", prefix: "TH" },
  lossOrder: { orderKey: "lossOrders", approvalKey: "lossApprovals", prefix: "BS" },
  overflowOrder: { orderKey: "overflowOrders", approvalKey: "overflowApprovals", prefix: "BY" },
};

const MODULE_TEMPLATE_META = {
  purchase: { label: "采购订单", supportsPrint: true, supportsTemplateDownload: true },
  requisition: { label: "科室请领", supportsPrint: true, supportsTemplateDownload: true },
  stockIn: { label: "一级库入库", supportsPrint: true, supportsTemplateDownload: true },
  stockOut: { label: "一级库出库", supportsPrint: true, supportsTemplateDownload: true },
  stockCheck: { label: "一级库盘点", supportsPrint: true, supportsTemplateDownload: true },
  returnOrder: { label: "一级库退货", supportsPrint: true, supportsTemplateDownload: true },
  lossOrder: { label: "一级库报损", supportsPrint: true, supportsTemplateDownload: true },
  overflowOrder: { label: "一级库报溢", supportsPrint: true, supportsTemplateDownload: true },
};

const MODULE_TEMPLATE_TYPE_MAP = {
  purchase: "operation-purchase",
  requisition: "operation-requisition",
  stockIn: "operation-stock-in",
  stockOut: "operation-stock-out",
  stockCheck: "operation-stock-check",
  returnOrder: "operation-return",
  lossOrder: "operation-loss",
  overflowOrder: "operation-overflow",
};

const BUSINESS_TEMPLATE_SCOPE = "business";

function businessTemplateType(moduleKey) {
  return MODULE_TEMPLATE_TYPE_MAP[moduleKey] || moduleKey;
}

function businessTemplateMatchesModule(moduleKey, template = {}) {
  const expectedType = businessTemplateType(moduleKey);
  const content = template.content || {};
  const templateType = template.templateType || content.templateType || content.moduleKey || expectedType;
  const contentModuleKey = content.moduleKey || moduleKey;
  return templateType === expectedType && contentModuleKey === moduleKey;
}

function withBusinessTemplateContext(moduleKey, payload = {}) {
  const templateType = businessTemplateType(moduleKey);
  return {
    ...payload,
    templateType,
    content: payload.content
      ? {
          ...payload.content,
          moduleKey,
          templateType,
        }
      : payload.content,
  };
}

const MODULE_EXPORT_LABELS = {
  purchase: "采购订单",
  requisition: "科室请领",
  stockIn: "一级库入库",
  stockOut: "一级库出库",
  stockCheck: "一级库盘点",
  returnOrder: "一级库退货",
  lossOrder: "一级库报损",
  overflowOrder: "一级库报溢",
};

const WORKFLOW_FALLBACK_MODULES = {
  overflowOrder: "lossOrder",
};

const MODULE_ORDER_NO_FIELDS = {
  stockCheck: "checkNo",
  returnOrder: "returnNo",
  lossOrder: "lossNo",
  overflowOrder: "overflowNo",
};

const STATUS_EXPORT_LABELS = {
  draft: "草稿",
  approving: "审核中",
  approved: "已审核",
  rejected: "驳回",
  cancelled: "已取消",
  completed: "已完成",
  inventorySyncError: "库存同步异常",
  countedPendingApproval: "盘点待审核",
};

const MODE_EXPORT_LABELS = {
  manual: "手工录入",
  clone: "克隆创建",
  fromHistory: "参照历史",
  fromPurchase: "参照采购",
  fromRequisition: "参照请领",
  fromStockIn: "参照入库",
  serial: "串行审批",
  parallel: "并行审批",
};

const OUTBOUND_TYPE_LABELS = {
  requisition: "参照请领",
  fromRequisition: "参照请领",
  stockIn: "参照入库",
  fromStockIn: "参照入库",
  manual: "科室领用",
};

const COMMON_EXPORT_COLUMNS = [
  { key: "orderNo", label: "单据编号" },
  { key: "status", label: "状态" },
  { key: "mode", label: "来源方式" },
  { key: "businessDate", label: "业务日期" },
  { key: "relatedNo", label: "关联单号" },
  { key: "totalQuantity", label: "总数量" },
  { key: "totalAmount", label: "总金额" },
  { key: "createTime", label: "创建时间" },
];

const MODULE_EXPORT_COLUMNS = {
  purchase: [
    { key: "purchaseDept", label: "采购科室" },
    { key: "purchaseUser", label: "采购人" },
    { key: "supplierCode", label: "供应商" },
    { key: "arrivalDeadline", label: "到货截止" },
  ],
  requisition: [
    { key: "requestDept", label: "请领科室" },
    { key: "requestUser", label: "请领人" },
    { key: "requisitionType", label: "请领类型" },
    { key: "parentWarehouse", label: "上级库房" },
    { key: "requestTime", label: "请领日期" },
  ],
  stockIn: [
    { key: "purchaseDept", label: "采购科室" },
    { key: "storekeeper", label: "库管员" },
    { key: "supplierCode", label: "供应商" },
    { key: "warehouseCode", label: "入库库房" },
    { key: "deliveryNo", label: "送货单号" },
    { key: "inboundTime", label: "入库日期" },
  ],
  stockOut: [
    { key: "useDept", label: "领用科室" },
    { key: "useUser", label: "领用人" },
    { key: "warehouseCode", label: "出库库房" },
    { key: "outboundType", label: "出库类型" },
    { key: "outboundTime", label: "出库日期" },
  ],
  stockCheck: [
    { key: "warehouseCode", label: "盘点库房" },
    { key: "checker", label: "盘点人" },
    { key: "checkNo", label: "盘点单号" },
    { key: "checkDate", label: "盘点日期" },
  ],
  returnOrder: [
    { key: "purchaseDept", label: "采购科室" },
    { key: "returnPerson", label: "退货人" },
    { key: "supplierCode", label: "供应商" },
    { key: "warehouseCode", label: "退货库房" },
    { key: "returnDate", label: "退货日期" },
  ],
  lossOrder: [
    { key: "warehouseCode", label: "报损库房" },
    { key: "lossPerson", label: "报损人" },
    { key: "lossDate", label: "报损日期" },
    { key: "reason", label: "报损原因" },
  ],
  overflowOrder: [
    { key: "warehouseCode", label: "报溢库房" },
    { key: "overflowPerson", label: "报溢人" },
    { key: "overflowDate", label: "报溢日期" },
    { key: "reason", label: "报溢原因" },
  ],
};

const MODULE_PRINT_EXTRA_COLUMNS = {
  purchase: [
    { key: "contactInfo", label: "联系方式" },
    { key: "relatedRequisitionNo", label: "关联请领单号" },
  ],
  requisition: [
    { key: "relatedHistoryNo", label: "关联历史单号" },
  ],
  stockIn: [
    { key: "purchaser", label: "采购员" },
    { key: "receiver", label: "收货人" },
    { key: "relatedPurchaseNo", label: "关联采购单号" },
  ],
  stockOut: [
    { key: "relatedRequisitionNo", label: "关联请领单号" },
    { key: "relatedStockInNo", label: "关联入库单号" },
  ],
  returnOrder: [
    { key: "returnNo", label: "退货单号" },
    { key: "relatedStockInNo", label: "关联入库单号" },
  ],
  lossOrder: [
    { key: "lossNo", label: "报损单号" },
  ],
  overflowOrder: [
    { key: "overflowNo", label: "报溢单号" },
  ],
};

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

function todayText() {
  return nowISO().slice(0, 10);
}

function dayToken() {
  return todayText().replaceAll("-", "");
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

function isTruthyFlag(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function toTrimmed(value) {
  return String(value ?? "").trim();
}

function normalizeText(value, max, fieldName, required = false) {
  const text = toTrimmed(value);
  if (required && !text) throw new HttpError(400, `${fieldName}不能为空`);
  if (text.length > max) throw new HttpError(400, `${fieldName}最多 ${max} 个字符`);
  return text;
}

function normalizeOutboundTypeValue(value, mode) {
  const text = toTrimmed(value);
  if (text) return OUTBOUND_TYPE_LABELS[text] || text;
  if (mode === "fromRequisition") return OUTBOUND_TYPE_LABELS.fromRequisition;
  if (mode === "fromStockIn") return OUTBOUND_TYPE_LABELS.fromStockIn;
  return "";
}

function parseDateOnly(value, fieldName) {
  const text = toTrimmed(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new HttpError(400, `${fieldName}日期格式不正确`);
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new HttpError(400, `${fieldName}日期格式不正确`);
  return date;
}

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function activeItems(items) {
  return (items || []).filter((item) => item.deleteFlag !== 1);
}

function getModuleMeta(moduleKey) {
  const meta = MODULES[moduleKey];
  if (!meta) throw new HttpError(404, "业务模块不存在");
  return meta;
}

function getBuckets(db, moduleKey) {
  const meta = getModuleMeta(moduleKey);
  return {
    orders: db[meta.orderKey],
    approvals: db[meta.approvalKey],
    prefix: meta.prefix,
  };
}

function getOrderApprovals(approvals, orderId) {
  return approvals.filter((item) => Number(item.orderId) === Number(orderId));
}

function resolveActor(payload = {}, currentUser = null, fallback = "system") {
  return currentUser?.username || payload.actor || fallback;
}

function normalizeApprovalTimeLimit(value) {
  if (value == null || value === "") return null;
  const hours = Number(value);
  if (!Number.isInteger(hours) || hours <= 0) {
    throw new HttpError(400, "Workflow approval time limit must be a positive integer");
  }
  return hours;
}

function syncApprovalNodeState(approval) {
  const approverStatuses = Array.isArray(approval.approverStatuses) ? approval.approverStatuses : [];
  const approvedStatuses = approverStatuses.filter((item) => item.approvalResult === "approved");
  const rejectedStatus = approverStatuses.find((item) => item.approvalResult === "rejected") || null;

  approval.approvers = approverStatuses.map((item) => item.approver);

  if (rejectedStatus) {
    approval.approvalResult = "rejected";
    approval.rejectReason = rejectedStatus.rejectReason || "";
    approval.approvalTime = rejectedStatus.approvalTime || "";
    approval.actor = rejectedStatus.actor || rejectedStatus.approver || "";
    approval.pendingApprovers = [];
    return approval;
  }

  const approved =
    approval.approvalMode === "parallel"
      ? approverStatuses.length > 0 && approvedStatuses.length === approverStatuses.length
      : approvedStatuses.length > 0;

  if (approved) {
    const lastApproved = approvedStatuses
      .slice()
      .sort((a, b) => new Date(a.approvalTime || 0).getTime() - new Date(b.approvalTime || 0).getTime())
      .pop();
    approval.approvalResult = "approved";
    approval.rejectReason = "";
    approval.approvalTime = lastApproved?.approvalTime || "";
    approval.actor = lastApproved?.actor || lastApproved?.approver || "";
    approval.pendingApprovers = [];
    return approval;
  }

  approval.approvalResult = "";
  approval.rejectReason = "";
  approval.approvalTime = "";
  approval.actor = "";
  approval.pendingApprovers = approverStatuses.filter((item) => !item.approvalResult).map((item) => item.approver);
  return approval;
}

function findPendingApproverStatus(approval, actor) {
  if (!approval) return null;
  return (approval.approverStatuses || []).find(
    (item) => item.approver === actor && !item.approvalResult
  ) || null;
}

function createOrderNo(prefix, items) {
  return `${prefix}${dayToken()}${String(activeItems(items).length + 1).padStart(4, "0")}`;
}

function materialMap(db) {
  return new Map((db.materials || []).map((item) => [item.code, item]));
}

function isInventoryCompletedStatus(status) {
  const normalized = String(status || "").trim().toLowerCase();
  return INVENTORY_COMPLETED_STATUSES.has(normalized) || INVENTORY_COMPLETED_STATUSES.has(String(status || ""));
}

function addWarehouseStock(stockMap, materialCode, warehouseCode, expectedWarehouseCode, quantityDelta) {
  if (!materialCode || String(warehouseCode || "") !== String(expectedWarehouseCode || "")) return;
  const current = stockMap.get(materialCode) || 0;
  stockMap.set(materialCode, round2(current + Number(quantityDelta || 0)));
}

function getWarehouseCurrentStockMap(db, warehouseCode) {
  const stockMap = new Map();
  for (const row of db.inventoryOpenings || []) {
    if (row.deleteFlag === 1 || !isInventoryCompletedStatus(row.bizStatus ?? row.auditStatus ?? row.audit_status)) continue;
    addWarehouseStock(stockMap, row.materialCode, row.warehouseCode, warehouseCode, row.openingQty);
  }

  const movements = [
    { rows: db.stockIns || [], sign: 1 },
    { rows: db.stockOuts || [], sign: -1 },
    { rows: db.returnOrders || [], sign: -1 },
    { rows: db.lossOrders || [], sign: -1 },
    { rows: db.overflowOrders || [], sign: 1 },
  ];

  for (const movement of movements) {
    for (const order of activeItems(movement.rows)) {
      if (!isInventoryCompletedStatus(order.status)) continue;
      for (const line of order.lines || []) {
        addWarehouseStock(stockMap, line.materialCode, order.warehouseCode, warehouseCode, movement.sign * Number(line.quantity || 0));
      }
    }
  }

  for (const order of activeItems(db.stockChecks || [])) {
    if (!isInventoryCompletedStatus(order.status)) continue;
    for (const line of order.lines || []) {
      addWarehouseStock(stockMap, line.materialCode, order.warehouseCode, warehouseCode, Number(line.diffQuantity || 0));
    }
  }

  return stockMap;
}

function supplierMap(db) {
  return new Map((db.suppliers || []).map((item) => [item.code, item]));
}

function warehouseMap(db) {
  return new Map((db.warehouses || []).map((item) => [item.code, item]));
}

function isSuperAdminUser(currentUser = null) {
  return Boolean(currentUser?.roles?.some((role) => Number(role.id) === 1));
}

function warehouseDataScope(db, currentUser = null) {
  if (!currentUser) return new Set();
  if (isSuperAdminUser(currentUser)) return null;
  return new Set(
    (db.warehouses || [])
      .filter((item) => Number(item.enabled ?? item.status ?? 1) === 1)
      .filter((item) => Number(item.manager) === Number(currentUser.id))
      .map((item) => item.code)
      .filter(Boolean)
  );
}

function rowWarehouseCode(row = {}) {
  return toTrimmed(row.warehouseCode || row.code || row.parentWarehouse || row.parentWarehouseCode);
}

function canAccessWarehouse(scopedCodes, warehouseCode) {
  if (scopedCodes === null) return true;
  const code = toTrimmed(warehouseCode);
  return Boolean(code && scopedCodes.has(code));
}

function assertWarehouseDataAccess(db, currentUser, warehouseCode, operation = "操作") {
  const scopedCodes = warehouseDataScope(db, currentUser);
  if (canAccessWarehouse(scopedCodes, warehouseCode)) return;
  throw new HttpError(403, `当前账号无权${operation}该库房数据`);
}

function filterWarehouseScopedRows(rows = [], db, currentUser, options = {}) {
  const scopedCodes = warehouseDataScope(db, currentUser);
  if (scopedCodes === null) return rows;
  return (rows || []).filter((row) => {
    if (options.excludeGlobal && row.scope === "all") return false;
    return canAccessWarehouse(scopedCodes, rowWarehouseCode(row));
  });
}

function logMatchesWarehouseScope(log = {}, db, scopedCodes) {
  if (scopedCodes === null) return true;
  const targetType = toTrimmed(log.targetType);
  const targetId = Number(log.targetId);
  const moduleMeta = MODULES[targetType];
  if (moduleMeta) {
    const order = activeItems(db[moduleMeta.orderKey] || []).find((item) => Number(item.id) === targetId);
    return canAccessWarehouse(scopedCodes, orderWarehouseCode(targetType, order));
  }
  if (targetType === "warehouse") {
    const content = toTrimmed(log.operateContent);
    return Array.from(scopedCodes).some((code) => content.includes(code));
  }
  return false;
}

function filterWarehouseScopedLogs(logs = [], db, currentUser = null) {
  const scopedCodes = warehouseDataScope(db, currentUser);
  if (scopedCodes === null) return logs;
  return (logs || []).filter((log) => logMatchesWarehouseScope(log, db, scopedCodes));
}

function orderWarehouseCode(moduleKey, order = {}) {
  if (moduleKey === "requisition") return toTrimmed(order.parentWarehouse);
  if (["stockIn", "stockOut", "stockCheck", "returnOrder", "lossOrder", "overflowOrder"].includes(moduleKey)) {
    return toTrimmed(order.warehouseCode);
  }
  return "";
}

function orderBusinessDate(moduleKey, order = {}) {
  return {
    requisition: order.requestTime,
    stockIn: order.inboundTime,
    stockOut: order.outboundTime,
    stockCheck: order.checkDate,
    returnOrder: order.returnDate,
    lossOrder: order.lossDate,
    overflowOrder: order.overflowDate,
  }[moduleKey] || order.createTime || todayText();
}

function monthToken(value) {
  const text = toTrimmed(value);
  return /^\d{4}-\d{2}/.test(text) ? text.slice(0, 7) : todayText().slice(0, 7);
}

function isActiveSeal(warehouse) {
  if (warehouse?.status !== "sealed") return false;
  if (!warehouse.sealUntil) return true;
  const endTime = new Date(warehouse.sealUntil).getTime();
  return Number.isNaN(endTime) || endTime > Date.now();
}

function latestMonthlyAction(db, warehouseCode, month) {
  return (db.monthlyRecords || [])
    .filter((item) =>
      item.warehouseCode === warehouseCode &&
      item.month === month &&
      ["preClose", "cancelPreClose", "close", "reverse"].includes(item.action) &&
      (item.status || "success") === "success"
    )
    .sort((a, b) => new Date(a.operateTime || 0).getTime() - new Date(b.operateTime || 0).getTime())
    .pop() || null;
}

function assertWarehouseBusinessAllowed(db, moduleKey, order = {}, operation = "操作", options = {}) {
  const warehouseCode = orderWarehouseCode(moduleKey, order);
  if (!warehouseCode) return;

  const warehouse = warehouseMap(db).get(warehouseCode);
  if (!warehouse || Number(warehouse.enabled) !== 1) {
    if (options.allowInvalidWarehouse) return;
    throw new HttpError(400, "库房不存在或已停用");
  }

  if (isActiveSeal(warehouse)) {
    throw new HttpError(400, `库房 ${warehouseCode} 已暂封，不能执行${operation}`);
  }

  const month = monthToken(orderBusinessDate(moduleKey, order));
  const monthlyAction = latestMonthlyAction(db, warehouseCode, month);
  if (monthlyAction?.action === "close") {
    throw new HttpError(400, `库房 ${warehouseCode} ${month} 已正式月结，不能执行${operation}`);
  }
  if (monthlyAction?.action === "preClose") {
    throw new HttpError(400, `库房 ${warehouseCode} ${month} 已预月结，不能执行${operation}`);
  }
}

function appendTimeline(order, action, remark = "", actor = "system") {
  order.timeline = order.timeline || [];
  order.timeline.push({
    action,
    label: STATUS_LABELS[action] || action,
    remark,
    actor,
    time: nowISO(),
  });
}

function logOperation(db, operateType, targetType, targetId, operateContent, actor = "system") {
  db.logs.push({
    id: nextId(db.logs),
    operateType,
    targetType,
    targetId,
    operateContent,
    actor,
    operateTime: nowISO(),
  });
}

function matchIncludes(value, expected) {
  const needle = toTrimmed(expected).toLowerCase();
  if (!needle) return true;
  return String(value ?? "").toLowerCase().includes(needle);
}

function matchEquals(value, expected) {
  const normalizedExpected = toTrimmed(expected);
  if (!normalizedExpected) return true;
  return String(value ?? "") === normalizedExpected;
}

function getRelatedOrderNo(item) {
  return item.relatedRequisitionNo || item.relatedStockInNo || item.relatedPurchaseNo || item.relatedHistoryNo || "";
}

function getOrderDateValue(item) {
  const keys = [
    "arrivalDeadline",
    "requestTime",
    "inboundTime",
    "outboundTime",
    "checkDate",
    "returnDate",
    "lossDate",
    "overflowDate",
    "createTime",
  ];
  const key = keys.find((field) => item[field]);
  return key ? String(item[key]).slice(0, 10) : "";
}

function exportModuleLabel(moduleKey) {
  return MODULE_EXPORT_LABELS[moduleKey] || MODULE_TEMPLATE_META[moduleKey]?.label || moduleKey;
}

function exportColumnsForModule(moduleKey) {
  const moduleColumns = MODULE_EXPORT_COLUMNS[moduleKey] || [];
  if (moduleKey === "stockCheck") {
    return [
      COMMON_EXPORT_COLUMNS[0],
      COMMON_EXPORT_COLUMNS[1],
      ...moduleColumns,
      { key: "mode", label: "来源方式" },
      { key: "businessDate", label: "业务日期" },
      { key: "checkResult", label: "盘点结果" },
      { key: "totalQuantity", label: "盘点物资总数量" },
      { key: "totalAmount", label: "盘点差异金额" },
      COMMON_EXPORT_COLUMNS[7],
    ];
  }
  return [
    COMMON_EXPORT_COLUMNS[0],
    COMMON_EXPORT_COLUMNS[1],
    ...moduleColumns,
    ...COMMON_EXPORT_COLUMNS.slice(2),
  ];
}

function normalizeExportFormat(format) {
  return toTrimmed(format).toLowerCase() === "pdf" ? "pdf" : "excel";
}

function exportTimestamp() {
  return nowISO().replace(/[-:.TZ]/g, "").slice(0, 14);
}

function exportFileName(moduleKey, format, template = false, templateType = "") {
  const suffix = format === "pdf" ? "pdf" : "xls";
  const actionName = template ? (templateType === "print" ? "print-template" : "import-template") : "export";
  return `${moduleKey}_${actionName}_${exportTimestamp()}.${suffix}`;
}

function lineSummaryValue(row, key) {
  if (row[key] != null) return row[key];
  const lines = Array.isArray(row.lines) ? row.lines : [];
  if (key === "totalQuantity") {
    return round2(lines.reduce((sum, line) => sum + Number(line.quantity ?? line.actualQuantity ?? 0), 0));
  }
  if (key === "totalAmount") {
    return round2(lines.reduce((sum, line) => sum + Number(line.amount ?? line.actualAmount ?? 0), 0));
  }
  return "";
}

function aggregateCheckResult(lines = []) {
  const results = new Set(lines.map((line) => line.result).filter(Boolean));
  if (!lines.length || !results.size || results.has("unCounted")) return "unCounted";
  if (results.size === 1 && results.has("normal")) return "normal";
  return "abnormal";
}

function checkResultLabel(value) {
  return {
    unCounted: "未盘点",
    normal: "正常",
    abnormal: "异常",
    overflow: "盘盈",
    loss: "盘亏",
  }[value] || value || "";
}

function exportCellValue(moduleKey, row, key) {
  if (key === "status") return STATUS_EXPORT_LABELS[row.status] || row.status || "";
  if (key === "mode") return MODE_EXPORT_LABELS[row.mode] || row.mode || "";
  if (key === "businessDate") return getOrderDateValue(row);
  if (key === "relatedNo") return getRelatedOrderNo(row);
  if (key === "checkResult") return checkResultLabel(row.checkResult || aggregateCheckResult(row.lines || []));
  if (key === "totalQuantity" || key === "totalAmount") return lineSummaryValue(row, key);
  if (key === "createTime") return String(row.createTime || "").replace("T", " ").slice(0, 19);
  return row[key];
}

function formatExportCell(value) {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map((item) => formatExportCell(item)).join(";");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeHtml(value) {
  return formatExportCell(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildWorkbookBuffer(title, columns, rows, moduleKey) {
  const headerHtml = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const rowsHtml = rows
    .map((row) =>
      `<tr>${columns
        .map((column) => `<td>${escapeHtml(exportCellValue(moduleKey, row, column.key))}</td>`)
        .join("")}</tr>`
    )
    .join("");
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    table { border-collapse: collapse; }
    th, td { border: 1px solid #888; padding: 6px 8px; mso-number-format: "\\@"; }
    th { background: #f2f2f2; font-weight: 700; }
  </style>
</head>
<body>
  <h2>${escapeHtml(title)}</h2>
  <p>导出时间：${escapeHtml(formatExportDateTime())}；记录数：${rows.length}</p>
  <table>
    <thead><tr>${headerHtml}</tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;
  return Buffer.from(`\uFEFF${html}`, "utf8");
}

function toUtf16BeHex(value) {
  const source = Buffer.from(formatExportCell(value), "utf16le");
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
  for (const char of formatExportCell(value)) {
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

function buildPdfBuffer(title, columns, rows, moduleKey) {
  const lines = [
    title,
    `导出时间：${formatExportDateTime()}；记录数：${rows.length}`,
    columns.map((column) => column.label).join(" | "),
    ...rows.map((row) =>
      columns
        .map((column) => formatExportCell(exportCellValue(moduleKey, row, column.key)))
        .join(" | ")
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

function buildDownloadFile({ moduleKey, format, title, rows, template = false, templateType = "" }) {
  const columns = exportColumnsForModule(moduleKey);
  if (format === "pdf") {
    return {
      fileName: exportFileName(moduleKey, format, template, templateType),
      contentType: "application/pdf",
      content: buildPdfBuffer(title, columns, rows, moduleKey),
    };
  }
  return {
    fileName: exportFileName(moduleKey, format, template, templateType),
    contentType: "application/vnd.ms-excel; charset=utf-8",
    content: buildWorkbookBuffer(title, columns, rows, moduleKey),
  };
}

function templateRowsForModule(moduleKey) {
  return [
    Object.fromEntries(exportColumnsForModule(moduleKey).map((column) => [column.key, ""])),
  ];
}

function parseIdList(value) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => parseIdList(item));
  }
  return String(value ?? "")
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isFinite(item));
}

function listByFilters(moduleKey, items, query) {
  const keyword = toTrimmed(query.keyword).toLowerCase();
  const status = toTrimmed(query.status);
  const mode = toTrimmed(query.mode);
  const startDate = toTrimmed(query.startDate);
  const endDate = toTrimmed(query.endDate);

  return activeItems(items).filter((item) => {
    if (status && item.status !== status) return false;
    if (keyword && !JSON.stringify(item).toLowerCase().includes(keyword)) return false;
    if (mode && item.mode !== mode) return false;

    const orderDate = getOrderDateValue(item);
    if (startDate && orderDate && orderDate < startDate) return false;
    if (endDate && orderDate && orderDate > endDate) return false;

    if (moduleKey === "purchase") {
      if (!matchIncludes(item.purchaseDept, query.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, query.supplierCode)) return false;
    }

    if (moduleKey === "requisition") {
      if (!matchIncludes(item.requestDept, query.requestDept)) return false;
      if (!matchIncludes(item.requisitionType, query.requisitionType)) return false;
      if (!matchIncludes(item.requestUser, query.requestUser)) return false;
    }

    if (moduleKey === "stockIn") {
      if (!matchIncludes(item.purchaseDept, query.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, query.supplierCode)) return false;
      if (!matchEquals(item.warehouseCode, query.warehouseCode)) return false;
      if (!matchIncludes(item.deliveryNo, query.deliveryNo)) return false;
      if (!matchIncludes(item.storekeeper, query.storekeeper)) return false;
    }

    if (moduleKey === "stockOut") {
      if (!matchIncludes(item.useDept, query.useDept)) return false;
      if (!matchIncludes(item.outboundType, query.outboundType)) return false;
      if (!matchIncludes(getRelatedOrderNo(item), query.relatedNo)) return false;
    }

    if (moduleKey === "stockCheck") {
      if (!matchEquals(item.warehouseCode, query.warehouseCode)) return false;
      if (!matchIncludes(item.checker, query.checker)) return false;
    }

    if (moduleKey === "returnOrder") {
      if (!matchIncludes(item.purchaseDept, query.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, query.supplierCode)) return false;
      if (!matchEquals(item.warehouseCode, query.warehouseCode)) return false;
      if (!matchIncludes(getRelatedOrderNo(item), query.relatedNo)) return false;
    }

    if (moduleKey === "lossOrder") {
      if (!matchEquals(item.warehouseCode, query.warehouseCode)) return false;
      if (!matchIncludes(item.lossPerson, query.lossPerson)) return false;
    }

    if (moduleKey === "overflowOrder") {
      if (!matchEquals(item.warehouseCode, query.warehouseCode)) return false;
      if (!matchIncludes(item.overflowPerson, query.overflowPerson)) return false;
    }

    return true;
  });
}

function summarize(lines, quantityKey = "quantity", amountKey = "amount") {
  return {
    totalQuantity: round2(lines.reduce((sum, line) => sum + Number(line[quantityKey] || 0), 0)),
    totalAmount: round2(lines.reduce((sum, line) => sum + Number(line[amountKey] || 0), 0)),
  };
}

function stockCheckQuantityTotal(lines = []) {
  return round2(lines.reduce((sum, line) => sum + Number(line.actualQuantity ?? line.quantity ?? 0), 0));
}

function stockCheckDifferenceAmount(lines = []) {
  return round2(lines.reduce((sum, line) => sum + Number(line.diffAmount || 0), 0));
}

function ensureEditable(order) {
  if (!["draft", "rejected"].includes(order.status)) {
    throw new HttpError(400, "该单据已进入下游流程，不能编辑");
  }
}

function workflowMissingError(moduleKey) {
  return new HttpError(400, `${MODULE_EXPORT_LABELS[moduleKey] || moduleKey}审批流程未配置，请先配置审批流程`);
}

function getWorkflow(db, moduleKey, options = {}) {
  const workflow = db.workflows?.[moduleKey];
  if (!Array.isArray(workflow) || workflow.length === 0) {
    if (options.allowMissing) return [];
    throw workflowMissingError(moduleKey);
  }
  return workflow;
}

async function getEffectiveWorkflow(db, moduleKey) {
  const persistedWorkflow = await getPersistedWorkflow("business", moduleKey);
  if (Array.isArray(persistedWorkflow) && persistedWorkflow.length) return persistedWorkflow;
  const workflow = getWorkflow(db, moduleKey, { allowMissing: true });
  if (workflow.length) return workflow;

  const fallbackModuleKey = WORKFLOW_FALLBACK_MODULES[moduleKey];
  if (fallbackModuleKey) {
    const persistedFallbackWorkflow = await getPersistedWorkflow("business", fallbackModuleKey);
    if (Array.isArray(persistedFallbackWorkflow) && persistedFallbackWorkflow.length) return persistedFallbackWorkflow;
    const fallbackWorkflow = getWorkflow(db, fallbackModuleKey, { allowMissing: true });
    if (fallbackWorkflow.length) return fallbackWorkflow;
  }

  throw workflowMissingError(moduleKey);
}

function buildApprovalRecords(approvals, orderId, workflow) {
  const submittedAt = nowISO();
  for (const node of workflow) {
    approvals.push(syncApprovalNodeState({
      id: nextId(approvals),
      orderId,
      approvalNode: Number(node.node),
      nodeName: node.name,
      approvers: [...(node.approvers || [])],
      approverStatuses: (node.approvers || []).map((approver) => ({
        approver,
        approvalResult: "",
        rejectReason: "",
        approvalTime: "",
        actor: "",
      })),
      pendingApprovers: [...(node.approvers || [])],
      approvalMode: node.mode || "serial",
      approvalTimeLimit: node.approvalTimeLimit == null ? null : Number(node.approvalTimeLimit),
      approvalResult: "",
      rejectReason: "",
      approvalTime: "",
      active: Number(node.node) === Number(workflow[0].node) ? 1 : 0,
      createTime: submittedAt,
      actor: "",
    }));
  }
}

function approvalNodeDisplayName(approval) {
  const name = String(approval?.nodeName || "").trim();
  if (name) return name;
  const node = String(approval?.approvalNode || "").trim();
  return node ? `节点 ${node}` : "审批节点";
}

function nextPendingApproval(approvals, orderId) {
  return approvals
    .filter((item) => Number(item.orderId) === Number(orderId) && item.active === 1 && item.approvalResult === "")
    .sort((a, b) => a.approvalNode - b.approvalNode)[0] || null;
}

function activateNextApproval(approvals, orderId, currentNode) {
  const next = approvals
    .filter((item) => Number(item.orderId) === Number(orderId) && item.approvalNode > currentNode)
    .sort((a, b) => a.approvalNode - b.approvalNode)[0];
  if (next) {
    next.active = 1;
    next.createTime = nowISO();
  }
  return next || null;
}

function inventoryPrice(material) {
  const qty = Number(material.stockQty || 0);
  const amount = Number(material.stockAmount || 0);
  return qty > 0 ? round2(amount / qty) : round2(material.price || 0);
}

function warehouseRequired(db, code, fieldName = "Warehouse") {
  const warehouse = warehouseMap(db).get(code);
  if (!warehouse || warehouse.enabled !== 1) throw new HttpError(400, `${fieldName} is invalid or disabled`);
  return warehouse;
}

function supplierRequired(db, code) {
  const supplier = supplierMap(db).get(code);
  if (!supplier || supplier.enabled !== 1) throw new HttpError(400, "Supplier is invalid or disabled");
  return supplier;
}

function departmentRequired(db, value) {
  const text = toTrimmed(value);
  const department = (db.organizations || []).find(
    (item) => [item.orgName, item.orgCode, item.id].some((candidate) => String(candidate || "") === text)
  );
  if (!department) throw new HttpError(400, "Purchase department is invalid or disabled");
  return text;
}

function activeUserRequired(db, value, fieldName = "Purchase user") {
  const text = toTrimmed(value);
  const user = (db.users || []).find(
    (item) =>
      Number(item.status ?? 1) === 1 &&
      [item.username, item.realName, item.id].some((candidate) => String(candidate || "") === text)
  );
  if (!user) throw new HttpError(400, `${fieldName} is invalid or disabled`);
  return text;
}

function allowedModes(moduleKey) {
  return {
    purchase: ["manual", "fromRequisition"],
    requisition: ["manual", "clone", "fromHistory"],
    stockIn: ["manual", "fromPurchase"],
    stockOut: ["manual", "fromRequisition", "fromStockIn"],
    stockCheck: ["manual"],
    returnOrder: ["manual", "fromStockIn"],
    lossOrder: ["manual"],
    overflowOrder: ["manual"],
  }[moduleKey] || ["manual"];
}

function validateMode(moduleKey, mode) {
  const finalMode = toTrimmed(mode) || "manual";
  if (!allowedModes(moduleKey).includes(finalMode)) {
    throw new HttpError(400, `Mode ${finalMode} is not supported for ${moduleKey}`);
  }
  return finalMode;
}

function enrichStandardLines(lines, materials, options = {}) {
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, "Missing required line items");
  return lines.map((line, index) => {
    const material = materials.get(line.materialCode);
    if (!material || material.enabled !== 1) throw new HttpError(400, "Selected material is invalid or disabled");
    const quantity = Number(line.quantity);
    const requestedQuantity = line.requestedQuantity == null ? null : Number(line.requestedQuantity);
    const unitPrice = round2(line.unitPrice ?? material.price);
    const expectedAmount = round2(quantity * unitPrice);
    const amount = line.amount == null || line.amount === "" ? expectedAmount : round2(line.amount);
    if (!(quantity > 0)) throw new HttpError(400, `Line ${index + 1} quantity must be greater than 0`);
    if (!(unitPrice > 0)) throw new HttpError(400, `Line ${index + 1} unit price must be greater than 0`);
    if (!(amount > 0)) throw new HttpError(400, `Line ${index + 1} amount must be greater than 0`);
    if (
      options.requireAmountMismatchConfirmation &&
      Math.abs(amount - expectedAmount) > 0.009 &&
      !options.amountMismatchConfirmed
    ) {
      throw new HttpError(400, `第 ${index + 1} 行入库金额与数量×单价不一致，请确认后再保存`);
    }
    if (requestedQuantity != null && options.minQuantityFromRequested && quantity < requestedQuantity) {
      throw new HttpError(400, `Line ${index + 1} quantity cannot be less than requested quantity`);
    }
    return {
      materialCode: material.code,
      materialName: material.name,
      specification: material.specification,
      unit: material.unit,
      quantity: round2(quantity),
      requestedQuantity: requestedQuantity == null ? null : round2(requestedQuantity),
      unitPrice,
      amount,
      remark: normalizeText(line.remark, 100, `Line ${index + 1} remark`),
    };
  });
}

function enrichInventoryChangeLines(lines, materials, mode, options = {}) {
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, "Missing required line items");
  const currentStockByMaterialCode = options.currentStockByMaterialCode || new Map();
  const normalizedLines = lines.map((line, index) => {
    const material = materials.get(line.materialCode);
    if (!material || material.enabled !== 1) throw new HttpError(400, "Selected material is invalid or disabled");
    const stockQuantity = round2(Number(
      currentStockByMaterialCode.has(material.code)
        ? currentStockByMaterialCode.get(material.code)
        : (line.stockQuantity ?? material.stockQty)
    ));
    const quantity = Number(line.quantity);
    const unitPrice = round2(line.unitPrice ?? inventoryPrice(material) ?? material.price);
    const amount = line.amount == null ? round2(quantity * unitPrice) : round2(line.amount);
    if (!(quantity > 0)) throw new HttpError(400, `Line ${index + 1} quantity must be greater than 0`);
    if (!(unitPrice > 0)) throw new HttpError(400, `Line ${index + 1} unit price must be greater than 0`);
    if (mode === "out" && quantity > stockQuantity) {
      throw new HttpError(400, `第 ${index + 1} 行出库数量 ${quantity} 超过当前库存 ${stockQuantity}，物资编码：${line.materialCode}`);
    }
    return {
      materialCode: material.code,
      materialName: material.name,
      specification: material.specification,
      unit: material.unit,
      quantity: round2(quantity),
      unitPrice,
      amount,
      stockQuantity,
      remark: normalizeText(line.remark, 50, `Line ${index + 1} remark`),
    };
  });
  if (mode === "out") {
    const requestedByMaterial = new Map();
    const stockByMaterial = new Map();
    for (const line of normalizedLines) {
      requestedByMaterial.set(line.materialCode, round2((requestedByMaterial.get(line.materialCode) || 0) + Number(line.quantity || 0)));
      stockByMaterial.set(line.materialCode, line.stockQuantity);
    }
    for (const [materialCode, requestedQuantity] of requestedByMaterial) {
      const stockQuantity = Number(stockByMaterial.get(materialCode) || 0);
      if (requestedQuantity > stockQuantity) {
        throw new HttpError(400, `物资 ${materialCode} 本次扣减总数量 ${requestedQuantity} 超过当前总库存 ${stockQuantity}`);
      }
    }
  }
  return normalizedLines;
}

function enrichStockCheckLines(lines, materials, currentStockByMaterialCode = new Map()) {
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, "Missing required line items");
  return lines.map((line, index) => {
    const material = materials.get(line.materialCode);
    if (!material || material.enabled !== 1) throw new HttpError(400, "Selected material is invalid or disabled");
    const bookQuantity = round2(Number(
      line.bookQuantity ?? (
        currentStockByMaterialCode.has(material.code) ? currentStockByMaterialCode.get(material.code) : material.stockQty
      )
    ));
    const bookPrice = round2(Number(line.bookPrice ?? inventoryPrice(material) ?? material.price));
    const actualQuantity = line.actualQuantity == null || line.actualQuantity === "" ? null : round2(Number(line.actualQuantity));
    const actualPrice = line.actualPrice == null || line.actualPrice === "" ? null : round2(Number(line.actualPrice));
    if (actualQuantity != null && actualQuantity < 0) throw new HttpError(400, `Line ${index + 1} actual quantity cannot be negative`);
    if (actualPrice != null && !(actualPrice > 0)) throw new HttpError(400, `Line ${index + 1} actual price must be greater than 0`);
    const actualAmount = actualQuantity == null ? null : round2(actualQuantity * (actualPrice ?? bookPrice));
    const diffQuantity = actualQuantity == null ? null : round2(actualQuantity - bookQuantity);
    const bookAmount = round2(bookQuantity * bookPrice);
    const diffAmount = actualAmount == null ? null : round2(actualAmount - bookAmount);
    const result = diffQuantity == null ? "unCounted" : diffQuantity === 0 ? "normal" : diffQuantity > 0 ? "overflow" : "loss";
    return {
      materialCode: material.code,
      materialName: material.name,
      specification: material.specification,
      unit: material.unit,
      bookQuantity,
      bookPrice,
      bookAmount,
      actualQuantity,
      actualPrice: actualQuantity == null ? null : round2(actualPrice ?? bookPrice),
      actualAmount,
      diffQuantity,
      diffAmount,
      result,
      remark: normalizeText(line.remark, 50, `Line ${index + 1} remark`),
    };
  });
}

function aggregateStockCheckResult(lines = []) {
  const results = new Set(lines.map((line) => line.result).filter(Boolean));
  if (!lines.length || !results.size || results.has("unCounted")) return "unCounted";
  if (results.size === 1 && results.has("normal")) return "normal";
  return "abnormal";
}

function validatePurchase(db, payload) {
  const mode = validateMode("purchase", payload.mode);
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode, 30, "Supplier", true));
  let relatedRequisition = null;
  let lines = payload.lines;
  if (parseDateOnly(payload.arrivalDeadline, "Arrival deadline") <= startOfTodayUtc()) {
    throw new HttpError(400, "Arrival deadline must be later than today");
  }
  if (mode === "fromRequisition") {
    relatedRequisition = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedRequisitionNo));
    if (!relatedRequisition || ["completed", "cancelled"].includes(relatedRequisition.status)) {
      throw new HttpError(400, "Related requisition is invalid for purchase reference");
    }
    const requestedByMaterial = new Map((relatedRequisition.lines || []).map((line) => [line.materialCode, line]));
    lines = (payload.lines || []).map((line, index) => {
      const sourceLine = requestedByMaterial.get(line.materialCode);
      if (!sourceLine) throw new HttpError(400, `Line ${index + 1} is not included in related requisition`);
      return {
        ...line,
        requestedQuantity: sourceLine.quantity,
      };
    });
  }
  return {
    mode,
    purchaseDept: departmentRequired(db, normalizeText(payload.purchaseDept, 50, "Purchase department", true)),
    purchaseUser: activeUserRequired(db, normalizeText(payload.purchaseUser, 50, "Purchase user", true)),
    supplierCode: supplier.code,
    contactInfo: normalizeText(payload.contactInfo || supplier.contactInfo || "", 20, "Contact info", true),
    arrivalDeadline: toTrimmed(payload.arrivalDeadline),
    relatedRequisitionNo: normalizeText(payload.relatedRequisitionNo, 30, "Related requisition no"),
    remark: normalizeText(payload.remark, 100, "Purchase remark"),
    lines: enrichStandardLines(lines, materialMap(db), { minQuantityFromRequested: mode === "fromRequisition" }),
  };
}

function validateRequisition(db, payload) {
  const mode = validateMode("requisition", payload.mode);
  let source = null;
  if (["clone", "fromHistory"].includes(mode)) {
    source = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedHistoryNo));
    if (!source) throw new HttpError(400, "Related history requisition does not exist");
  }
  parseDateOnly(payload.requestTime, "Request date");
  const hasPayloadLines = Array.isArray(payload.lines) && payload.lines.some((line) => toTrimmed(line?.materialCode));
  const lines = source && !hasPayloadLines ? source.lines : payload.lines;
  const parentWarehouse = warehouseRequired(
    db,
    normalizeText(payload.parentWarehouse || source?.parentWarehouse, 20, "Parent warehouse", true)
  );
  return {
    mode,
    requisitionType: normalizeText(payload.requisitionType || source?.requisitionType, 30, "Requisition type", true),
    requestDept: normalizeText(payload.requestDept || source?.requestDept, 50, "Request department", true),
    parentWarehouse: parentWarehouse.code,
    requestUser: normalizeText(payload.requestUser || source?.requestUser, 50, "Request user", true),
    requestTime: toTrimmed(payload.requestTime),
    relatedHistoryNo: normalizeText(payload.relatedHistoryNo, 30, "Related history no"),
    remark: normalizeText(payload.remark, 100, "Requisition remark"),
    lines: enrichStandardLines(lines, materialMap(db)),
  };
}

function validateStockIn(db, payload) {
  const mode = validateMode("stockIn", payload.mode);
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode, 30, "Supplier", true));
  const warehouse = warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  parseDateOnly(payload.inboundTime, "Inbound date");
  const deliveryNo = normalizeText(payload.deliveryNo, 30, "送货单号");
  if (deliveryNo) {
    const conflict = activeItems(db.stockIns).find((item) => {
      const sameDeliveryNo = toTrimmed(item.deliveryNo).toLowerCase() === deliveryNo.toLowerCase();
      const sameOrderId = payload.id != null && Number(item.id) === Number(payload.id);
      const sameOrderNo = payload.orderNo && item.orderNo === payload.orderNo;
      return sameDeliveryNo && !sameOrderId && !sameOrderNo;
    });
    if (conflict) {
      throw new HttpError(400, `送货单号已关联入库单 ${conflict.orderNo}，请更换后再保存`);
    }
  }
  if (mode === "fromPurchase") {
    const related = activeItems(db.purchaseOrders).find((item) => item.orderNo === toTrimmed(payload.relatedPurchaseNo));
    if (!related) throw new HttpError(400, "Related purchase order does not exist");
  }
  return {
    mode,
    purchaseDept: normalizeText(payload.purchaseDept, 50, "Purchase department", true),
    storekeeper: normalizeText(payload.storekeeper, 50, "Storekeeper", true),
    purchaser: normalizeText(payload.purchaser, 50, "Purchaser", true),
    supplierCode: supplier.code,
    warehouseCode: warehouse.code,
    receiver: normalizeText(payload.receiver, 50, "Receiver"),
    deliveryNo,
    inboundTime: toTrimmed(payload.inboundTime),
    relatedPurchaseNo: normalizeText(payload.relatedPurchaseNo, 30, "Related purchase no"),
    remark: normalizeText(payload.remark, 100, "Stock-in remark"),
    lines: enrichStandardLines(payload.lines, materialMap(db), {
      requireAmountMismatchConfirmation: true,
      amountMismatchConfirmed: isTruthyFlag(payload.stockInAmountMismatchConfirmed),
    }),
  };
}

function validateStockOut(db, payload) {
  const mode = validateMode("stockOut", payload.mode);
  const warehouse = warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  const currentStockByMaterialCode = getWarehouseCurrentStockMap(db, warehouse.code);
  let source = null;
  if (mode === "fromRequisition") {
    source = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedRequisitionNo));
    if (!source) throw new HttpError(400, "Related requisition does not exist");
  }
  if (mode === "fromStockIn") {
    source = activeItems(db.stockIns).find((item) => item.orderNo === toTrimmed(payload.relatedStockInNo));
    if (!source) throw new HttpError(400, "Related stock-in order does not exist");
  }
  parseDateOnly(payload.outboundTime, "Outbound date");
  const hasPayloadLines = Array.isArray(payload.lines) && payload.lines.some((line) => toTrimmed(line?.materialCode));
  const lines = source && !hasPayloadLines ? source.lines : payload.lines;

  return {
    mode,
    outboundType: normalizeText(normalizeOutboundTypeValue(payload.outboundType, mode), 30, "Outbound type", true),
    useDept: normalizeText(payload.useDept || source?.requestDept, 50, "Use department", true),
    useUser: normalizeText(payload.useUser || source?.requestUser || source?.receiver, 50, "Use user", true),
    warehouseCode: warehouse.code,
    outboundTime: toTrimmed(payload.outboundTime),
    relatedRequisitionNo: normalizeText(payload.relatedRequisitionNo, 30, "Related requisition no"),
    relatedStockInNo: mode === "fromStockIn" ? normalizeText(payload.relatedStockInNo, 30, "Related stock-in no") : "",
    remark: normalizeText(payload.remark, 100, "Stock-out remark"),
    lines: enrichInventoryChangeLines(lines, materialMap(db), "out", { currentStockByMaterialCode }),
  };
}

function validateStockCheck(db, payload) {
  const warehouse = warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  const currentStockByMaterialCode = getWarehouseCurrentStockMap(db, warehouse.code);
  parseDateOnly(payload.checkDate, "Check date");
  return {
    mode: "manual",
    checkNo: normalizeText(payload.checkNo, 20, "Check no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    checkDate: toTrimmed(payload.checkDate),
    checker: activeUserRequired(db, normalizeText(payload.checker, 20, "Checker", true), "Checker"),
    remark: normalizeText(payload.remark, 100, "Check remark"),
    lines: enrichStockCheckLines(payload.lines, materialMap(db), currentStockByMaterialCode),
  };
}

function validateReturnOrder(db, payload) {
  const mode = validateMode("returnOrder", payload.mode);
  let relatedStockIn = null;
  if (mode === "fromStockIn") {
    relatedStockIn = activeItems(db.stockIns).find((item) => item.orderNo === toTrimmed(payload.relatedStockInNo));
    if (!relatedStockIn || !["approved", "completed"].includes(relatedStockIn.status)) {
      throw new HttpError(400, "Related stock-in cannot be referenced");
    }
  }
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode || relatedStockIn?.supplierCode, 30, "Supplier", true));
  const warehouse = warehouseRequired(
    db,
    normalizeText(payload.warehouseCode || relatedStockIn?.warehouseCode, 20, "Warehouse code", true)
  );
  const currentStockByMaterialCode = getWarehouseCurrentStockMap(db, warehouse.code);
  parseDateOnly(payload.returnDate, "Return date");
  const hasPayloadLines = Array.isArray(payload.lines) && payload.lines.some((line) => toTrimmed(line?.materialCode));
  const sourceLines = relatedStockIn && !hasPayloadLines ? relatedStockIn.lines : payload.lines;
  const lines = enrichInventoryChangeLines(sourceLines, materialMap(db), "out", { currentStockByMaterialCode }).map((line) => {
    if (mode === "fromStockIn") {
      const sourceLine = (relatedStockIn.lines || []).find((item) => item.materialCode === line.materialCode);
      const returned = Number(sourceLine?.returnedQuantity || 0);
      const inboundQty = Number(sourceLine?.quantity || 0);
      if (!sourceLine || Number(line.quantity) + returned > inboundQty) {
        throw new HttpError(400, "Return quantity exceeds available referenced stock-in quantity");
      }
      line.inboundQuantity = inboundQty;
    }
    return line;
  });
  return {
    mode,
    returnNo: normalizeText(payload.returnNo, 20, "Return no"),
    supplierCode: supplier.code,
    purchaseDept: departmentRequired(db, normalizeText(payload.purchaseDept || relatedStockIn?.purchaseDept, 50, "Purchase department", true)),
    warehouseCode: warehouse.code,
    returnPerson: activeUserRequired(db, normalizeText(payload.returnPerson, 20, "Return person", true), "Return person"),
    returnDate: toTrimmed(payload.returnDate),
    relatedStockInNo: normalizeText(payload.relatedStockInNo, 30, "Related stock-in no"),
    remark: normalizeText(payload.remark, 100, "Return remark"),
    lines,
  };
}

function validateLossOrder(db, payload) {
  const warehouse = warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  const currentStockByMaterialCode = getWarehouseCurrentStockMap(db, warehouse.code);
  parseDateOnly(payload.lossDate, "Loss date");
  const reason = normalizeText(payload.reason ?? payload.lossReason, 100, "Loss reason", true);
  return {
    mode: "manual",
    lossNo: normalizeText(payload.lossNo, 20, "Loss no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    lossDate: toTrimmed(payload.lossDate),
    lossPerson: normalizeText(payload.lossPerson, 20, "Loss person", true),
    lossReason: reason,
    reason,
    remark: normalizeText(payload.remark, 100, "Loss remark"),
    lines: enrichInventoryChangeLines(payload.lines, materialMap(db), "out", { currentStockByMaterialCode }),
  };
}

function validateOverflowOrder(db, payload) {
  const warehouse = warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  const currentStockByMaterialCode = getWarehouseCurrentStockMap(db, warehouse.code);
  parseDateOnly(payload.overflowDate, "Overflow date");
  const reason = normalizeText(payload.reason ?? payload.overflowReason, 100, "Overflow reason", true);
  return {
    mode: "manual",
    overflowNo: normalizeText(payload.overflowNo, 20, "Overflow no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    overflowDate: toTrimmed(payload.overflowDate),
    overflowPerson: normalizeText(payload.overflowPerson, 20, "Overflow person", true),
    overflowReason: reason,
    reason,
    remark: normalizeText(payload.remark, 100, "Overflow remark"),
    lines: enrichInventoryChangeLines(payload.lines, materialMap(db), "in", { currentStockByMaterialCode }),
  };
}

function normalizePayload(moduleKey, db, payload) {
  if (moduleKey === "purchase") return validatePurchase(db, payload);
  if (moduleKey === "requisition") return validateRequisition(db, payload);
  if (moduleKey === "stockIn") return validateStockIn(db, payload);
  if (moduleKey === "stockOut") return validateStockOut(db, payload);
  if (moduleKey === "stockCheck") return validateStockCheck(db, payload);
  if (moduleKey === "returnOrder") return validateReturnOrder(db, payload);
  if (moduleKey === "lossOrder") return validateLossOrder(db, payload);
  if (moduleKey === "overflowOrder") return validateOverflowOrder(db, payload);
  throw new HttpError(404, "业务模块不存在");
}

function alignEditableOrderNo(moduleKey, normalized, fallbackOrderNo) {
  const orderNoField = MODULE_ORDER_NO_FIELDS[moduleKey];
  if (!orderNoField) return { ...normalized, orderNo: fallbackOrderNo };
  const orderNo = normalized[orderNoField] || fallbackOrderNo;
  return { ...normalized, [orderNoField]: orderNo, orderNo };
}

function applyInventoryDelta(db, line, quantityDelta, amountDelta, order, actor, changeType) {
  const material = db.materials.find((item) => item.code === line.materialCode);
  if (!material) throw new HttpError(400, "Material not found for inventory update");
  const nextQty = round2(Number(material.stockQty) + Number(quantityDelta));
  const nextAmount = round2(Number(material.stockAmount) + Number(amountDelta));
  if (nextQty < 0 || nextAmount < 0) throw new HttpError(400, "Inventory update would result in negative stock");
  material.stockQty = nextQty;
  material.stockAmount = nextAmount;
  db.inventoryChangeLogs.push({
    id: nextId(db.inventoryChangeLogs),
    materialCode: material.code,
    changeType,
    changeQuantity: round2(quantityDelta),
    changeAmount: round2(amountDelta),
    relatedOrderId: order.id,
    relatedOrderNo: order.orderNo,
    relatedOrderType: order.moduleKey,
    operateUser: actor,
    operateTime: nowISO(),
  });
}

function applyInventoryIn(db, order, actor, type = "stockIn") {
  for (const line of order.lines) applyInventoryDelta(db, line, line.quantity, line.amount, order, actor, type);
}

function applyInventoryOut(db, order, actor, type = "stockOut") {
  for (const line of order.lines) applyInventoryDelta(db, line, -Number(line.quantity), -Number(line.amount), order, actor, type);
}

function applyStockCheckInventory(db, order, actor) {
  for (const line of order.lines) {
    if (line.diffQuantity != null && line.diffQuantity !== 0) {
      applyInventoryDelta(db, line, line.diffQuantity, line.diffAmount || 0, order, actor, "stockCheck");
    }
  }
}

function createPurchaseOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("purchase", db, payload);
  const order = { id: nextId(db.purchaseOrders), moduleKey: "purchase", orderNo: payload.orderNo || createOrderNo("CG", db.purchaseOrders), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Order created", actor);
  db.purchaseOrders.push(order);
  logOperation(db, "createPurchaseOrder", "purchase", order.id, order.orderNo, actor);
  return order;
}

function createRequisitionOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("requisition", db, payload);
  const order = { id: nextId(db.requisitions), moduleKey: "requisition", orderNo: payload.orderNo || createOrderNo("QL", db.requisitions), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], routeResult: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Order created", actor);
  db.requisitions.push(order);
  logOperation(db, "createRequisition", "requisition", order.id, order.orderNo, actor);
  return order;
}

function createStockInOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("stockIn", db, payload);
  const order = { id: nextId(db.stockIns), moduleKey: "stockIn", orderNo: payload.orderNo || createOrderNo("RK", db.stockIns), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Order created", actor);
  db.stockIns.push(order);
  logOperation(db, "createStockIn", "stockIn", order.id, order.orderNo, actor);
  return order;
}

function createStockOutOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("stockOut", db, payload);
  const order = { id: nextId(db.stockOuts), moduleKey: "stockOut", orderNo: payload.orderNo || createOrderNo("CK", db.stockOuts), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Order created", actor);
  db.stockOuts.push(order);
  logOperation(db, "createStockOut", "stockOut", order.id, order.orderNo, actor);
  return order;
}

function createStockCheckOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("stockCheck", db, payload);
  const differenceAmount = stockCheckDifferenceAmount(data.lines);
  const order = { id: nextId(db.stockChecks), moduleKey: "stockCheck", orderNo: data.checkNo || createOrderNo("PD", db.stockChecks), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], totalQuantity: stockCheckQuantityTotal(data.lines), totalAmount: differenceAmount, differenceAmount, checkResult: aggregateStockCheckResult(data.lines), ...data };
  appendTimeline(order, order.status, "Stock check created", actor);
  db.stockChecks.push(order);
  logOperation(db, "createStockCheck", "stockCheck", order.id, order.orderNo, actor);
  return order;
}

function createReturnOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("returnOrder", db, payload);
  const order = { id: nextId(db.returnOrders), moduleKey: "returnOrder", orderNo: data.returnNo || createOrderNo("TH", db.returnOrders), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Return order created", actor);
  db.returnOrders.push(order);
  logOperation(db, "createReturnOrder", "returnOrder", order.id, order.orderNo, actor);
  return order;
}

function createLossOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("lossOrder", db, payload);
  const order = { id: nextId(db.lossOrders), moduleKey: "lossOrder", orderNo: data.lossNo || createOrderNo("BS", db.lossOrders), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Loss order created", actor);
  db.lossOrders.push(order);
  logOperation(db, "createLossOrder", "lossOrder", order.id, order.orderNo, actor);
  return order;
}

function createOverflowOrderInternal(db, payload, actor = "system") {
  const data = normalizePayload("overflowOrder", db, payload);
  const order = { id: nextId(db.overflowOrders), moduleKey: "overflowOrder", orderNo: data.overflowNo || createOrderNo("BY", db.overflowOrders), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], ...data, ...summarize(data.lines) };
  appendTimeline(order, order.status, "Overflow order created", actor);
  db.overflowOrders.push(order);
  logOperation(db, "createOverflowOrder", "overflowOrder", order.id, order.orderNo, actor);
  return order;
}

function generateDownstreamOrders(db, requisition, actor) {
  const stockOutLines = [];
  const purchaseLines = [];
  for (const line of requisition.lines) {
    const material = db.materials.find((item) => item.code === line.materialCode);
    if (material && material.isStocked === 1 && Number(material.stockQty) >= Number(line.quantity)) {
      stockOutLines.push({ materialCode: line.materialCode, quantity: line.quantity, unitPrice: material.price });
    } else {
      purchaseLines.push({ materialCode: line.materialCode, quantity: line.quantity, requestedQuantity: line.quantity, unitPrice: material?.price || line.unitPrice || 1 });
    }
  }
  const routeResult = [];
  if (stockOutLines.length) {
    const order = createStockOutOrderInternal(db, { mode: "fromRequisition", outboundType: "参照请领", useDept: requisition.requestDept, useUser: requisition.requestUser, warehouseCode: requisition.parentWarehouse, outboundTime: todayText(), relatedRequisitionNo: requisition.orderNo, lines: stockOutLines, status: "draft" }, actor);
    routeResult.push({ type: "stockOut", orderNo: order.orderNo, status: order.status });
  }
  if (purchaseLines.length) {
    const order = createPurchaseOrderInternal(db, { mode: "fromRequisition", purchaseDept: requisition.requestDept, purchaseUser: requisition.requestUser, supplierCode: "SUP-001", contactInfo: supplierMap(db).get("SUP-001")?.contactInfo || "", arrivalDeadline: new Date(Date.now() + 86400000).toISOString().slice(0, 10), relatedRequisitionNo: requisition.orderNo, lines: purchaseLines, status: "draft" }, actor);
    routeResult.push({ type: "purchase", orderNo: order.orderNo, status: order.status });
  }
  requisition.routeResult = routeResult;
}

function createModuleOrder(db, moduleKey, payload, actor) {
  if (moduleKey === "purchase") return createPurchaseOrderInternal(db, payload, actor);
  if (moduleKey === "requisition") return createRequisitionOrderInternal(db, payload, actor);
  if (moduleKey === "stockIn") return createStockInOrderInternal(db, payload, actor);
  if (moduleKey === "stockOut") return createStockOutOrderInternal(db, payload, actor);
  if (moduleKey === "stockCheck") return createStockCheckOrderInternal(db, payload, actor);
  if (moduleKey === "returnOrder") return createReturnOrderInternal(db, payload, actor);
  if (moduleKey === "lossOrder") return createLossOrderInternal(db, payload, actor);
  if (moduleKey === "overflowOrder") return createOverflowOrderInternal(db, payload, actor);
  throw new HttpError(404, "业务模块不存在");
}

function syncApprovedSideEffects(db, moduleKey, order, actor) {
  if (moduleKey === "requisition") return generateDownstreamOrders(db, order, actor);
  if (moduleKey === "stockIn") return applyInventoryIn(db, order, actor, "stockIn");
  if (moduleKey === "stockOut") {
    applyInventoryOut(db, order, actor, "stockOut");
    if (order.relatedRequisitionNo) {
      const requisition = db.requisitions.find((item) => item.orderNo === order.relatedRequisitionNo && item.deleteFlag !== 1);
      if (requisition) {
        requisition.status = "completed";
        requisition.updateTime = nowISO();
        appendTimeline(requisition, "completed", `Stock-out ${order.orderNo} approved`, actor);
      }
    }
    return;
  }
  if (moduleKey === "stockCheck") return applyStockCheckInventory(db, order, actor);
  if (moduleKey === "returnOrder") {
    applyInventoryOut(db, order, actor, "returnOrder");
    if (order.relatedStockInNo) {
      const source = db.stockIns.find((item) => item.orderNo === order.relatedStockInNo && item.deleteFlag !== 1);
      if (source) {
        for (const line of order.lines) {
          const sourceLine = source.lines.find((item) => item.materialCode === line.materialCode);
          if (sourceLine) sourceLine.returnedQuantity = round2(Number(sourceLine.returnedQuantity || 0) + Number(line.quantity));
        }
      }
    }
    return;
  }
  if (moduleKey === "lossOrder") return applyInventoryOut(db, order, actor, "lossOrder");
  if (moduleKey === "overflowOrder") return applyInventoryIn(db, order, actor, "overflowOrder");
}

function uncompletedBusinessSummary(db, month = "") {
  const pendingStatuses = new Set(["draft", "rejected", "approving"]);
  const result = [];
  for (const moduleKey of Object.keys(MODULES)) {
    const { orders } = getBuckets(db, moduleKey);
    for (const item of activeItems(orders)) {
      if (!pendingStatuses.has(item.status)) continue;
      if (month && !String(item.createTime || "").startsWith(month)) continue;
      result.push({ moduleKey, orderNo: item.orderNo, status: item.status, reason: "存在未完成业务" });
    }
  }
  return result;
}

export async function getBusinessOverview(currentUser = null) {
  const overview = await getBusinessOverviewDirect();
  const db = await readBusinessDb();
  const scopedWarehouses = filterWarehouseScopedRows(overview.warehouses || [], db, currentUser);
  if (isSuperAdminUser(currentUser)) return overview;
  return {
    ...overview,
    warehouses: scopedWarehouses,
    stats: {
      ...overview.stats,
      stockInCount: filterWarehouseScopedRows(db.stockIns || [], db, currentUser).length,
      stockOutCount: filterWarehouseScopedRows(db.stockOuts || [], db, currentUser).length,
      stockCheckCount: filterWarehouseScopedRows(db.stockChecks || [], db, currentUser).length,
      returnCount: filterWarehouseScopedRows(db.returnOrders || [], db, currentUser).length,
      lossCount: filterWarehouseScopedRows(db.lossOrders || [], db, currentUser).length,
      overflowCount: filterWarehouseScopedRows(db.overflowOrders || [], db, currentUser).length,
      warningCount: filterWarehouseScopedRows(await listWarningRecordsDirect({}), db, currentUser).length,
    },
  };
}

export async function getCurrentStockQuantity(query = {}, currentUser = null) {
  const materialCode = toTrimmed(query.materialCode);
  const warehouseCode = toTrimmed(query.warehouseCode);
  if (!materialCode) throw new HttpError(400, "Material code is required");
  if (!warehouseCode) throw new HttpError(400, "Warehouse code is required");
  const db = await readBusinessDb();
  assertWarehouseDataAccess(db, currentUser, warehouseCode, "查看");
  return {
    materialCode,
    warehouseCode,
    currentQty: await getCurrentStockQtyDirect(materialCode, warehouseCode),
  };
}

export async function listWarehouseStockMaterials(query = {}, currentUser = null) {
  const warehouseCode = toTrimmed(query.warehouseCode);
  if (!warehouseCode) throw new HttpError(400, "Warehouse code is required");
  const db = await readBusinessDb();
  assertWarehouseDataAccess(db, currentUser, warehouseCode, "查看");
  return listWarehouseStockMaterialsDirect(warehouseCode);
}

export async function getModuleWorkflow(moduleKey) {
  return getPersistedWorkflow("business", moduleKey);
}

export async function listWorkflowApprovers(query = {}) {
  const keyword = toTrimmed(query.keyword);
  const limitValue = Number(query.limit || 100);
  const limit = Number.isFinite(limitValue) ? Math.min(Math.max(limitValue, 1), 200) : 100;
  const users = await listUsersService({ keyword, status: 1 });

  return users.slice(0, limit).map((user) => ({
    id: user.id,
    username: user.username,
    realName: user.realName,
    orgId: user.orgId,
    orgName: user.orgName,
    phone: user.phone,
    email: user.email,
    value: user.username,
    label: `${user.realName || user.username} / ${user.username}${user.orgName ? ` / ${user.orgName}` : ""}`,
  }));
}

export async function saveModuleWorkflow(moduleKey, workflow) {
  return savePersistedWorkflow(
    "business",
    moduleKey,
    workflow.map((node, index) => ({
      node: Number(node.node || index + 1),
      name: normalizeText(node.name, 30, "Workflow node name", true),
      approvers: Array.isArray(node.approvers) ? node.approvers.map((item) => toTrimmed(item)).filter(Boolean) : [],
      mode: node.mode === "parallel" ? "parallel" : "serial",
      approvalTimeLimit: normalizeApprovalTimeLimit(node.approvalTimeLimit),
    }))
  );
}

export async function listOrders(moduleKey, query = {}) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  return listByFilters(moduleKey, orders, query).map((order) => {
    const currentApproval = nextPendingApproval(approvals, order.id);
    return {
      ...order,
      pendingApprovalNode: currentApproval?.approvalNode || null,
      pendingApprovalNodeName: currentApproval?.nodeName || "",
      pendingApprovers: currentApproval?.pendingApprovers || [],
      pendingApprovalMode: currentApproval?.approvalMode || "",
      pendingApprovalTimeLimit: currentApproval?.approvalTimeLimit ?? null,
    };
  });
}

export async function getOrderDetail(moduleKey, id) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  const currentApproval = nextPendingApproval(approvals, order.id);
  return {
    ...order,
    pendingApprovalNode: currentApproval?.approvalNode || null,
    pendingApprovalNodeName: currentApproval?.nodeName || "",
    pendingApprovers: currentApproval?.pendingApprovers || [],
    pendingApprovalMode: currentApproval?.approvalMode || "",
    pendingApprovalTimeLimit: currentApproval?.approvalTimeLimit ?? null,
  };
}

export async function createOrder(moduleKey, payload, currentUser = null) {
  const db = await readBusinessDb();
  const actor = resolveActor(payload, currentUser);
  const order = createModuleOrder(db, moduleKey, payload, actor);
  assertWarehouseBusinessAllowed(db, moduleKey, order, "新增单据");
  const { approvals } = getBuckets(db, moduleKey);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function updateOrder(moduleKey, id, payload, currentUser = null) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const index = orders.findIndex((item) => Number(item.id) === Number(id) && item.deleteFlag !== 1);
  if (index < 0) throw new HttpError(404, "单据不存在");
  ensureEditable(orders[index]);
  const normalized = normalizePayload(moduleKey, db, { ...orders[index], ...payload });
  assertWarehouseBusinessAllowed(db, moduleKey, { ...orders[index], ...normalized }, "修改单据");
  const summary =
    moduleKey === "stockCheck"
      ? {
          totalQuantity: stockCheckQuantityTotal(normalized.lines),
          totalAmount: stockCheckDifferenceAmount(normalized.lines),
          differenceAmount: stockCheckDifferenceAmount(normalized.lines),
          checkResult: aggregateStockCheckResult(normalized.lines),
        }
      : summarize(normalized.lines);
  const actor = resolveActor(payload, currentUser);
  const alignedNormalized = alignEditableOrderNo(moduleKey, normalized, orders[index].orderNo);
  orders[index] = { ...orders[index], ...alignedNormalized, ...summary, updateTime: nowISO() };
  appendTimeline(orders[index], orders[index].status, "Order updated", actor);
  logOperation(db, "updateOrder", moduleKey, orders[index].id, orders[index].orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, orders[index], getOrderApprovals(approvals, orders[index].id));
  return orders[index];
}

export async function deleteOrder(moduleKey, id, currentUser = null) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  ensureEditable(order);
  assertWarehouseBusinessAllowed(db, moduleKey, order, "删除单据", { allowInvalidWarehouse: true });
  const actor = resolveActor({}, currentUser);
  order.deleteFlag = 1;
  order.status = "cancelled";
  order.updateTime = nowISO();
  appendTimeline(order, "cancelled", "Order deleted", actor);
  logOperation(db, "deleteOrder", moduleKey, order.id, order.orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function submitOrder(moduleKey, id, payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  const actor = resolveActor(payload, currentUser);
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  if (!["draft", "rejected"].includes(order.status)) throw new HttpError(400, "当前状态不允许提交");
  assertWarehouseBusinessAllowed(db, moduleKey, order, "提交单据");
  if (moduleKey === "stockCheck" && !(order.lines || []).every((line) => line.actualQuantity != null && line.actualPrice != null)) {
    throw new HttpError(400, "Stock check actual quantity and price must be completed before submit");
  }
  for (let index = approvals.length - 1; index >= 0; index -= 1) {
    if (Number(approvals[index].orderId) === Number(order.id)) approvals.splice(index, 1);
  }
  buildApprovalRecords(approvals, order.id, await getEffectiveWorkflow(db, moduleKey));
  order.status = "approving";
  order.updateTime = nowISO();
  appendTimeline(order, "approving", "Submitted to workflow", actor);
  logOperation(db, "submitOrder", moduleKey, order.id, order.orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function approveOrder(moduleKey, id, payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  const actor = resolveActor(payload, currentUser, "manager_1");
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  if (order.status !== "approving") throw new HttpError(400, "当前状态不允许审核通过");
  assertWarehouseBusinessAllowed(db, moduleKey, order, "审核单据");
  const currentApproval = nextPendingApproval(approvals, order.id);
  if (!currentApproval) throw new HttpError(400, "未找到当前审批任务");
  const currentApprover = findPendingApproverStatus(currentApproval, actor);
  if (!currentApprover) throw new HttpError(403, "当前账号不在审批节点中");
  currentApprover.approvalResult = "approved";
  currentApprover.approvalTime = nowISO();
  currentApprover.actor = actor;
  currentApprover.rejectReason = "";
  syncApprovalNodeState(currentApproval);
  if (currentApproval.approvalMode === "parallel" && currentApproval.approvalResult !== "approved") {
    order.updateTime = nowISO();
    appendTimeline(order, "approving", `${approvalNodeDisplayName(currentApproval)} 已通过，等待其他审批人`, actor);
    logOperation(db, "approveOrder", moduleKey, order.id, order.orderNo, actor);
    await writeBusinessDb(db);
    await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
    return order;
  }
  currentApproval.active = 0;
  const nextApproval = activateNextApproval(approvals, order.id, currentApproval.approvalNode);
  if (nextApproval) {
    appendTimeline(order, "approving", `${approvalNodeDisplayName(currentApproval)} 已通过`, actor);
  } else {
    order.status = "approved";
    appendTimeline(
      order,
      "approved",
      `${approvalNodeDisplayName(currentApproval)} 已通过${payload.comment ? `：${payload.comment}` : ""}`,
      actor
    );
    try {
      syncApprovedSideEffects(db, moduleKey, order, actor);
    } catch (error) {
      order.status = "inventorySyncError";
      appendTimeline(order, "inventorySyncError", error.message, actor);
    }
  }
  order.updateTime = nowISO();
  logOperation(db, "approveOrder", moduleKey, order.id, order.orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function rejectOrder(moduleKey, id, payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  const actor = resolveActor(payload, currentUser, "manager_1");
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  if (order.status !== "approving") throw new HttpError(400, "当前状态不允许驳回");
  const reason = normalizeText(payload.reason, 50, "Reject reason", true);
  const currentApproval = nextPendingApproval(approvals, order.id);
  if (!currentApproval) throw new HttpError(400, "未找到当前审批任务");
  const currentApprover = findPendingApproverStatus(currentApproval, actor);
  if (!currentApprover) throw new HttpError(403, "当前账号不在审批节点中");
  currentApprover.approvalResult = "rejected";
  currentApprover.rejectReason = reason;
  currentApprover.approvalTime = nowISO();
  currentApprover.actor = actor;
  syncApprovalNodeState(currentApproval);
  currentApproval.active = 0;
  order.status = "rejected";
  order.rejectReason = reason;
  order.updateTime = nowISO();
  appendTimeline(order, "rejected", reason, actor);
  logOperation(db, "rejectOrder", moduleKey, order.id, order.orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function getOrderTimeline(moduleKey, id) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "单据不存在");
  return {
    orderNo: order.orderNo,
    status: order.status,
    timeline: order.timeline || [],
    approvals: approvals.filter((item) => Number(item.orderId) === Number(order.id)).sort((a, b) => a.approvalNode - b.approvalNode),
    routeResult: order.routeResult || [],
  };
}

export async function exportOrders(moduleKey, query = {}) {
  const rows = await listOrders(moduleKey, query);
  const scope = toTrimmed(query.scope) || "all";
  const currentPageIds = parseIdList(query.orderIds);
  const selectedId = Number(query.orderId);
  const scopedRows = scope === "selected" && Number.isFinite(selectedId)
    ? rows.filter((item) => Number(item.id) === selectedId)
    : scope === "currentPage" && currentPageIds.length
      ? rows.filter((item) => currentPageIds.includes(Number(item.id)))
      : rows;
  const format = normalizeExportFormat(query.format);
  return buildDownloadFile({
    moduleKey,
    rows: scopedRows,
    format,
    title: `${exportModuleLabel(moduleKey)}${format === "pdf" ? "PDF导出" : "Excel导出"}`,
  });
}

export async function getPrintTemplates(moduleKey) {
  getModuleMeta(moduleKey);
  const moduleMeta = MODULE_TEMPLATE_META[moduleKey] || { label: moduleKey };
  const templates = (await listGenericTemplates(BUSINESS_TEMPLATE_SCOPE, moduleKey))
    .filter((item) => businessTemplateMatchesModule(moduleKey, item))
    .map((item) => ({
      id: item.id,
      key: `business:${item.id}`,
      templateKey: `business:${item.id}`,
      templateName: item.templateName,
      name: item.templateName,
      templateType: item.templateType || businessTemplateType(moduleKey),
      type: item.isDefault === 1 ? "default" : "custom",
      scope: BUSINESS_TEMPLATE_SCOPE,
      content: item.content || {},
      isDefault: item.isDefault === 1,
      createUser: item.createUser,
      createTime: item.createTime,
      updateTime: item.updateTime,
    }));
  const defaultTemplate = {
    key: `${moduleKey}-default`,
    templateName: `${moduleMeta.label}默认模板`,
    name: `${moduleMeta.label}默认模板`,
    templateType: businessTemplateType(moduleKey),
    type: "default",
    scope: "system",
    useSystemDefault: true,
    isDefault: !templates.some((item) => item.isDefault),
  };
  return [defaultTemplate, ...templates];
}

export async function createPrintTemplate(moduleKey, payload = {}) {
  getModuleMeta(moduleKey);
  return createGenericTemplate(BUSINESS_TEMPLATE_SCOPE, moduleKey, withBusinessTemplateContext(moduleKey, payload));
}

export async function updatePrintTemplate(moduleKey, templateId, payload = {}) {
  getModuleMeta(moduleKey);
  const existing = (await listGenericTemplates(BUSINESS_TEMPLATE_SCOPE, moduleKey))
    .find((item) => String(item.id) === String(templateId));
  if (!existing || !businessTemplateMatchesModule(moduleKey, existing)) throw new HttpError(404, "Template not found");
  const template = await updateGenericTemplate(
    BUSINESS_TEMPLATE_SCOPE,
    moduleKey,
    templateId,
    withBusinessTemplateContext(moduleKey, payload)
  );
  return template;
}

export async function setDefaultPrintTemplate(moduleKey, templateId) {
  return updatePrintTemplate(moduleKey, templateId, { isDefault: 1 });
}

function formatPreviewAmount(value) {
  const normalized = String(value ?? "").replace(/[￥\u00a5,\s]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? `¥${amount.toFixed(2)}` : "-";
}

function isMoneyPrintKey(key) {
  return /(amount|price)$/i.test(String(key || ""));
}

function formatPrintDateValue(value, key = "") {
  const text = String(value ?? "").trim();
  if (!text) return "-";
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;

  const date = value instanceof Date ? value : new Date(text);
  if (Number.isNaN(date.getTime())) {
    return text.replace("T", " ").replace(/Z$/i, "").replace(/\.\d{3}$/, "");
  }

  const dateText = `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
  if (/date$/i.test(String(key || "")) && !/time$/i.test(String(key || ""))) return dateText;
  return `${dateText} ${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}:${padDatePart(date.getSeconds())}`;
}

function printScopeLabel(scope) {
  return {
    selected: "当前单据",
    currentPage: "当前页数据",
    all: "全部数据",
  }[scope] || scope || "-";
}

function firstText(item, keys = []) {
  for (const key of keys) {
    const value = toTrimmed(item?.[key]);
    if (value) return value;
  }
  return "";
}

function businessPreviewSubject(moduleKey, item = {}) {
  const candidates = {
    purchase: ["supplierName", "purchaseDept", "department", "buyer", "operator"],
    requisition: ["requestDept", "requester", "applicant", "department"],
    stockIn: ["supplierName", "warehouseName", "managerName", "purchaseDept"],
    stockOut: ["warehouseName", "receiveDept", "requestDept", "receiver"],
    stockCheck: ["warehouseName", "checker", "managerName"],
    returnOrder: ["supplierName", "warehouseName", "managerName"],
    lossOrder: ["warehouseName", "operator", "managerName"],
    overflowOrder: ["warehouseName", "operator", "managerName"],
  };
  return firstText(item, candidates[moduleKey] || []) || firstText(item, [
    "supplierName",
    "warehouseName",
    "department",
    "requestDept",
    "purchaseDept",
    "managerName",
    "operator",
  ]);
}

function buildSelectedPreviewRows(moduleKey, order = {}, limit = Number.POSITIVE_INFINITY) {
  return limitPrintRows(order.lines || [], limit).map((line, index) => ({
    key: `${order.id || order.orderNo || "selected"}-${index + 1}`,
    primary: line.materialName || line.materialCode || `第 ${index + 1} 行`,
    secondary:
      moduleKey === "stockCheck"
        ? [line.specification || "", `账面 ${line.bookQuantity ?? 0}`, `实盘 ${line.actualQuantity ?? 0}`]
            .filter(Boolean)
            .join(" / ")
        : [line.specification || "", `数量 ${line.quantity ?? 0}`, line.unitPrice != null ? `单价 ${formatPreviewAmount(line.unitPrice)}` : ""]
            .filter(Boolean)
            .join(" / "),
    amount:
      moduleKey === "stockCheck"
        ? `差异 ${line.diffQuantity ?? 0}`
        : formatPreviewAmount(line.amount ?? Number(line.quantity || 0) * Number(line.unitPrice || 0)),
  }));
}

function buildBatchPreviewRows(moduleKey, rows = [], limit = Number.POSITIVE_INFINITY) {
  return limitPrintRows(rows, limit).map((item, index) => ({
    key: item.id || item.orderNo || `batch-${index + 1}`,
    primary: item.orderNo || `第 ${index + 1} 条`,
    secondary: [
      STATUS_LABELS[item.status] || item.status || "",
      businessPreviewSubject(moduleKey, item),
      getOrderDateValue(item),
    ]
      .filter(Boolean)
      .join(" / "),
    amount:
      item.totalAmount != null
        ? formatPreviewAmount(item.totalAmount)
        : `${item.totalQuantity ?? item.lines?.length ?? 0} 项`,
  }));
}

function buildSelectedPreviewTable(moduleKey, order = {}, limit = 8) {
  const columns = moduleKey === "stockCheck"
    ? ["物资", "规格", "账面数", "实盘数", "差异"]
    : ["物资", "规格", "数量", "单价", "金额"];
  const rows = limitPrintRows(order.lines || [], limit).map((line, index) => ({
    key: `${order.id || order.orderNo || "selected-table"}-${index + 1}`,
    cells:
      moduleKey === "stockCheck"
        ? [
            line.materialName || line.materialCode || "-",
            line.specification || "-",
            String(line.bookQuantity ?? 0),
            String(line.actualQuantity ?? 0),
            String(line.diffQuantity ?? 0),
          ]
        : [
            line.materialName || line.materialCode || "-",
            line.specification || "-",
            String(line.quantity ?? 0),
            line.unitPrice == null ? "-" : formatPreviewAmount(line.unitPrice),
            formatPreviewAmount(line.amount ?? Number(line.quantity || 0) * Number(line.unitPrice || 0)),
          ],
  }));
  return { columns, rows };
}

function buildBatchPreviewTable(moduleKey, rows = [], limit = 8) {
  return {
    columns: ["单据号", "状态", "主体信息", "业务日期", "金额/摘要"],
    rows: limitPrintRows(rows, limit).map((item, index) => ({
      key: item.id || item.orderNo || `preview-${index + 1}`,
      cells: [
        item.orderNo || "-",
        STATUS_LABELS[item.status] || item.status || "-",
        businessPreviewSubject(moduleKey, item) || "-",
        getOrderDateValue(item) || "-",
        item.totalAmount != null
          ? formatPreviewAmount(item.totalAmount)
          : `${item.totalQuantity ?? item.lines?.length ?? 0} 项`,
      ],
    })),
  };
}

function normalizeBusinessTemplateContent(content = {}) {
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

function templateFieldKey(block = {}) {
  return block.fieldKey || (String(block.key || "").startsWith("field:") ? String(block.key).slice(6) : "");
}

function legacyBusinessPrintColumns(moduleKey, scope) {
  if (scope === "selected") {
    return moduleKey === "stockCheck"
      ? [
          { key: "materialCode", label: "物资编码" },
          { key: "materialName", label: "物资" },
          { key: "specification", label: "规格" },
          { key: "unit", label: "单位" },
          { key: "bookQuantity", label: "账面数" },
          { key: "bookPrice", label: "账面单价" },
          { key: "bookAmount", label: "账面金额" },
          { key: "actualQuantity", label: "实盘数" },
          { key: "actualPrice", label: "实盘单价" },
          { key: "actualAmount", label: "实盘金额" },
          { key: "diffQuantity", label: "差异" },
          { key: "diffAmount", label: "差异金额" },
          { key: "result", label: "明细盘点结果" },
          { key: "remark", label: "明细备注" },
        ]
      : [
          { key: "materialCode", label: "物资编码" },
          { key: "materialName", label: "物资" },
          { key: "specification", label: "规格" },
          { key: "unit", label: "单位" },
          { key: "quantity", label: "数量" },
          { key: "unitPrice", label: "单价" },
          { key: "amount", label: "金额" },
          { key: "stockQuantity", label: "当前库存" },
          { key: "remark", label: "明细备注" },
        ];
  }
  return [
    { key: "orderNo", label: "单据号" },
    { key: "status", label: "状态" },
    { key: "subject", label: "主体信息" },
    { key: "businessDate", label: "业务日期" },
    { key: "totalAmount", label: "金额" },
  ];
}

function legacyBusinessPrintRows(moduleKey, order, rows, scope) {
  if (scope === "selected") return order?.lines || [];
  return (rows || []).map((item) => ({
    ...item,
    subject: businessPreviewSubject(moduleKey, item),
    businessDate: getOrderDateValue(item),
  }));
}

function businessDetailColumns(moduleKey) {
  return legacyBusinessPrintColumns(moduleKey, "selected");
}

function businessDetailKeySet(moduleKey) {
  return new Set(businessDetailColumns(moduleKey).map((column) => column.key));
}

function hasBusinessDetailKeys(moduleKey, keys = []) {
  const detailKeys = businessDetailKeySet(moduleKey);
  return keys.some((key) => detailKeys.has(key));
}

function templateUsesBusinessDetails(moduleKey, blocks = []) {
  return hasBusinessDetailKeys(
    moduleKey,
    blocks.filter((block) => !block.hidden).map((block) => templateFieldKey(block))
  );
}

function businessRouteProgressLabel(order = {}) {
  const result = Array.isArray(order.routeResult) ? order.routeResult : [];
  if (!result.length) return order.status === "approved" ? "待生成下游单据" : "";
  return result.map((item) => `${item.type === "stockOut" ? "出库" : "采购"}:${item.orderNo}`).join(" / ");
}

function businessApprovalProgressLabel(order = {}) {
  if (order.status === "approved" || order.status === "completed") return "已审核";
  if (order.status === "rejected") return "已驳回";
  if (order.status === "approving") {
    const approvers = Array.isArray(order.pendingApprovers) ? order.pendingApprovers.filter(Boolean) : [];
    const nodeText = order.pendingApprovalNodeName || (order.pendingApprovalNode ? `节点${order.pendingApprovalNode}` : "待审核");
    return approvers.length ? `${nodeText} / ${approvers.join("、")}` : nodeText;
  }
  return "";
}

function businessPrintOrderValues(moduleKey, item = {}) {
  return {
    ...item,
    subject: businessPreviewSubject(moduleKey, item),
    businessDate: getOrderDateValue(item),
    relatedNo: getRelatedOrderNo(item),
    checkResult: checkResultLabel(item.checkResult || aggregateCheckResult(item.lines || [])),
    mode: MODE_EXPORT_LABELS[item.mode] || item.mode || "",
    outboundType: OUTBOUND_TYPE_LABELS[item.outboundType || item.mode] || item.outboundType || item.mode || "",
    routeProgress: businessRouteProgressLabel(item),
    approvalProgress: businessApprovalProgressLabel(item),
    totalQuantity: lineSummaryValue(item, "totalQuantity"),
    totalAmount: lineSummaryValue(item, "totalAmount"),
    differenceAmount: item.differenceAmount ?? item.totalAmount ?? "",
    orderRemark: item.remark || "",
    status: STATUS_EXPORT_LABELS[item.status] || item.status || "",
    createTime: item.createTime || "",
    updateTime: item.updateTime || "",
  };
}

function businessPrintColumns(moduleKey, scope) {
  const columns = [
    ...exportColumnsForModule(moduleKey),
    ...(MODULE_PRINT_EXTRA_COLUMNS[moduleKey] || []),
    { key: "subject", label: "主体信息" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "differenceAmount", label: "差异金额" },
    { key: "orderRemark", label: "单据备注" },
    ...businessDetailColumns(moduleKey),
  ];
  return columns.filter(
    (column, index, source) => source.findIndex((item) => item.key === column.key) === index
  );
}

function mergeBusinessPrintLine(moduleKey, order = {}, line = {}, index = 0) {
  const orderValues = businessPrintOrderValues(moduleKey, order || {});
  return {
    ...orderValues,
    ...line,
    __printKey: `${orderValues.id || orderValues.orderNo || "order"}-${line.materialCode || "line"}-${index + 1}`,
    orderRemark: orderValues.orderRemark,
  };
}

function businessPrintRows(moduleKey, order, rows, scope, options = {}) {
  const expandDetails = scope === "selected" || Boolean(options.expandDetails);
  if (expandDetails) {
    const sourceOrders = scope === "selected" ? (order ? [order] : []) : (rows || []);
    return sourceOrders.flatMap((item) => {
      const detailRows = Array.isArray(item?.lines) && item.lines.length ? item.lines : [{}];
      return detailRows.map((line, index) => mergeBusinessPrintLine(moduleKey, item, line, index));
    });
  }
  return (rows || []).map((item) => businessPrintOrderValues(moduleKey, item));
}

function businessPrintableRowCount(scope, order, rows, expandDetails = false) {
  if (scope === "selected") return (order?.lines || []).length;
  if (expandDetails) {
    return (rows || []).reduce((sum, item) => sum + Math.max(item?.lines?.length || 0, 1), 0);
  }
  return (rows || []).length;
}

function templateValueLabel(key, value) {
  if (key === "status") return STATUS_LABELS[value] || value || "-";
  if (key === "checkResult" || key === "result") return checkResultLabel(value) || "-";
  if (isMoneyPrintKey(key)) return formatPreviewAmount(value);
  if (value === undefined || value === null || value === "") return "-";
  if (/(time|date)$/i.test(String(key || ""))) return formatPrintDateValue(value, key);
  return String(value);
}

function limitPrintRows(rows = [], limit = 8) {
  return Number.isFinite(limit) ? rows.slice(0, limit) : rows;
}

function buildTemplateFields(moduleKey, payload, normalizedTemplate, order, rows, expandDetailsOverride = false) {
  const scope = ["all", "currentPage", "selected"].includes(toTrimmed(payload.scope))
    ? toTrimmed(payload.scope)
    : "selected";
  const blocks = [
    ...normalizedTemplate.layout.header,
    ...normalizedTemplate.layout.summary,
    ...normalizedTemplate.layout.footer,
  ];
  const expandDetails = expandDetailsOverride || templateUsesBusinessDetails(moduleKey, blocks);
  const printableRowCount = businessPrintableRowCount(scope, order, rows, expandDetails);
  const printableValues = businessPrintRows(moduleKey, order, rows, scope, { expandDetails })[0] || {};
  return blocks
    .filter((block) => !block.hidden)
    .slice(0, 6)
    .map((block) => {
      const key = templateFieldKey(block);
      let value = "";
      if (key) {
        value = printableValues[key] ?? order?.[key] ?? rows?.[0]?.[key] ?? "";
      } else if (block.key === "title") {
        value = normalizedTemplate.pageConfig?.pageTitle || MODULE_TEMPLATE_META[moduleKey]?.label || moduleKey;
      } else if (block.key === "summary") {
        value = `${printableRowCount} rows`;
      } else if (block.key === "operator") {
        value = payload.operator || payload.actor || "system";
      } else if (block.key === "remark") {
        value = block.content || payload.remark || "";
      } else if (["logo", "pageNumber", "customText"].includes(block.key)) {
        value = block.content || block.label || "";
      }
      return {
        label: block.label || block.key || "Field",
        value: templateValueLabel(key, value),
        align: block.align || "left",
        fontSize: Number(block.fontSize || 14),
        bold: Boolean(block.bold),
        italic: Boolean(block.italic),
        color: block.color || "",
        width: block.width || null,
        height: block.height || null,
      };
    });
}

function buildTemplateTable(moduleKey, normalizedTemplate, order, rows, scope, fallbackTable, limit = 8) {
  const availableColumns = businessPrintColumns(moduleKey, scope);
  const availableByKey = new Map(availableColumns.map((column) => [column.key, column]));
  const selectedColumns = normalizedTemplate.layout.table
    .filter((block) => !block.hidden)
    .map((block) => {
      const key = templateFieldKey(block);
      const column = availableByKey.get(key);
      return column ? { ...column, label: block.label || column.label } : null;
    })
    .filter(Boolean);
  if (!selectedColumns.length) return fallbackTable;

  const expandDetails = hasBusinessDetailKeys(moduleKey, selectedColumns.map((column) => column.key));
  const sourceRows = businessPrintRows(moduleKey, order, rows, scope, { expandDetails });
  return {
    columns: selectedColumns.map((column) => column.label),
    rows: limitPrintRows(sourceRows, limit).map((row, index) => ({
      key: row.__printKey || row.id || row.materialCode || row.orderNo || `template-row-${index + 1}`,
      cells: selectedColumns.map((column) => templateValueLabel(column.key, row?.[column.key])),
    })),
  };
}

function buildBusinessPrintPreview(moduleKey, payload, template, order, rows) {
  const moduleLabel = MODULE_TEMPLATE_META[moduleKey]?.label || moduleKey;
  const generatedAt = nowISO();
  const scope = ["all", "currentPage", "selected"].includes(toTrimmed(payload.scope))
    ? toTrimmed(payload.scope)
    : "selected";
  const previewLimit = Number.POSITIVE_INFINITY;
  const previewRows = scope === "selected" ? buildSelectedPreviewRows(moduleKey, order, previewLimit) : buildBatchPreviewRows(moduleKey, rows, previewLimit);
  const previewTable = scope === "selected" ? buildSelectedPreviewTable(moduleKey, order, previewLimit) : buildBatchPreviewTable(moduleKey, rows, previewLimit);
  const normalizedTemplate = normalizeBusinessTemplateContent(template.content || {});
  const hasTemplateContent = Boolean(template.content && (template.content.version || template.content.layout || template.content.blocks));
  const expandsTemplateDetails = hasTemplateContent && templateUsesBusinessDetails(moduleKey, normalizedTemplate.layout.table);
  const templateFields = buildTemplateFields(moduleKey, payload, normalizedTemplate, order, rows, expandsTemplateDetails);
  const templateTable = buildTemplateTable(moduleKey, normalizedTemplate, order, rows, scope, previewTable, previewLimit);
  const printableRowCount = businessPrintableRowCount(scope, order, rows, expandsTemplateDetails);

  return {
    title: normalizedTemplate.pageConfig?.pageTitle || `${moduleLabel}打印预览`,
    subtitle:
      scope === "selected"
        ? "展示当前业务单据的打印明细摘要。"
        : "展示当前打印范围内前几条业务数据的打印摘要。",
    templateName: template.name,
    generatedAt,
    paperSize: payload.paperSize || "A4",
    orientation: payload.orientation || "portrait",
    margin: payload.margin || "normal",
    primaryLabel: scope === "selected" ? "单据明细" : "单据列表",
    amountLabel: scope === "selected" && moduleKey === "stockCheck" ? "差异" : "金额/摘要",
    fields: hasTemplateContent && templateFields.length ? templateFields : [
      { label: "业务模块", value: moduleLabel },
      { label: "打印范围", value: printScopeLabel(scope) },
      { label: "单据编号", value: order?.orderNo || "批量单据" },
      { label: "记录数", value: String(printableRowCount) },
    ],
    rows: previewRows,
    footer: normalizedTemplate.pageConfig?.footerNote || "当前预览基于真实业务数据生成，可继续打印或返回调整参数。",
    watermark: normalizedTemplate.pageConfig?.watermark || "",
    table: hasTemplateContent ? templateTable : previewTable,
    summary: {
      totalRows: printableRowCount,
      generatedAt,
    },
  };
}

function buildBusinessPrintDocument(moduleKey, payload, template, order, rows, preview) {
  const scope = ["all", "currentPage", "selected"].includes(toTrimmed(payload.scope))
    ? toTrimmed(payload.scope)
    : "selected";
  const normalizedTemplate = normalizeBusinessTemplateContent(template.content || {});
  const hasTemplateContent = Boolean(template.content && (template.content.version || template.content.layout || template.content.blocks));
  const fallbackTable = scope === "selected"
    ? buildSelectedPreviewTable(moduleKey, order, Number.POSITIVE_INFINITY)
    : buildBatchPreviewTable(moduleKey, rows, Number.POSITIVE_INFINITY);
  const templateTable = buildTemplateTable(
    moduleKey,
    normalizedTemplate,
    order,
    rows,
    scope,
    fallbackTable,
    Number.POSITIVE_INFINITY
  );
  const expandsTemplateDetails = hasTemplateContent && templateUsesBusinessDetails(moduleKey, normalizedTemplate.layout.table);
  const printableRowCount = businessPrintableRowCount(scope, order, rows, expandsTemplateDetails);

  return {
    title: normalizedTemplate.pageConfig?.pageTitle || `${MODULE_TEMPLATE_META[moduleKey]?.label || moduleKey}打印文档`,
    subtitle: scope === "selected" ? "完整打印当前业务单据明细。" : `完整打印 ${rows.length} 条业务数据。`,
    templateName: template.name,
    generatedAt: preview.generatedAt,
    paperSize: preview.paperSize,
    orientation: preview.orientation,
    margin: preview.margin,
    fields: preview.fields,
    footer: preview.footer,
    watermark: preview.watermark,
    table: hasTemplateContent ? templateTable : fallbackTable,
    summary: {
      ...(preview.summary || {}),
      totalRows: printableRowCount,
      generatedAt: preview.generatedAt,
    },
  };
}

export async function printOrders(moduleKey, payload = {}) {
  const db = await readBusinessDb();
  const { orders } = getBuckets(db, moduleKey);
  const templates = await getPrintTemplates(moduleKey);
  const templateKey = toTrimmed(payload.templateKey);
  const templateId = toTrimmed(payload.templateId);
  const useSystemDefault = Boolean(payload.useSystemDefault);
  const template = useSystemDefault
    ? templates.find((item) => item.scope === "system") || templates[0]
    : templates.find((item) => templateKey && item.key === templateKey) ||
      templates.find((item) => templateId && (String(item.id || "") === templateId || item.key === templateId)) ||
      templates[0];
  if (!template) throw new HttpError(400, "打印模板不存在");
  const orientation = ["portrait", "landscape"].includes(toTrimmed(payload.orientation))
    ? toTrimmed(payload.orientation)
    : "portrait";
  const paperSize = ["A3", "A4", "A5"].includes(toTrimmed(payload.paperSize))
    ? toTrimmed(payload.paperSize)
    : "A4";
  const margin = ["narrow", "normal", "wide"].includes(toTrimmed(payload.margin))
    ? toTrimmed(payload.margin)
    : "normal";
  const scope = ["all", "currentPage", "selected"].includes(toTrimmed(payload.scope))
    ? toTrimmed(payload.scope)
    : "selected";
  const action = ["preview", "print"].includes(toTrimmed(payload.action))
    ? toTrimmed(payload.action)
    : "print";
  let order = null;
  if (payload.orderId != null && payload.orderId !== "") {
    order = activeItems(orders).find((item) => Number(item.id) === Number(payload.orderId));
    if (!order) throw new HttpError(404, "所选单据不存在");
  }
  const currentPageOrderIds = parseIdList(payload.orderIds || payload.ids)
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id));
  const activeOrders = activeItems(orders);
  const ordersById = new Map(activeOrders.map((item) => [Number(item.id), item]));
  const requestedOrders = currentPageOrderIds.map((id) => ordersById.get(id)).filter(Boolean);
  const rows = scope === "selected"
    ? (order ? [order] : requestedOrders)
    : scope === "currentPage" && currentPageOrderIds.length
      ? requestedOrders
      : activeOrders;
  const preview = buildBusinessPrintPreview(moduleKey, { ...payload, paperSize, orientation, margin, scope }, template, order, rows);
  const printableRowCount = preview.summary?.totalRows ?? businessPrintableRowCount(scope, order, rows);
  return {
    moduleKey,
    templateKey: template.key,
    templateName: template.name,
    orientation,
    paperSize,
    margin,
    scope,
    action,
    rowCount: printableRowCount,
    orderId: order?.id || null,
    orderNo: order?.orderNo || "",
    preview,
    printDocument: buildBusinessPrintDocument(
      moduleKey,
      { ...payload, paperSize, orientation, margin, scope },
      template,
      order,
      rows,
      preview
    ),
    printable: true,
    generatedAt: nowISO(),
  };
}

export async function downloadTemplate(moduleKey, query = {}) {
  getModuleMeta(moduleKey);
  const format = normalizeExportFormat(query.format);
  const templateType = toTrimmed(query.templateType) || "import";
  return buildDownloadFile({
    moduleKey,
    rows: templateRowsForModule(moduleKey),
    format,
    template: true,
    templateType,
    title: `${exportModuleLabel(moduleKey)}${templateType === "print" ? "打印模板" : "导入模板"}`,
  });
}

export async function getBusinessLogs(currentUser = null) {
  if (isSuperAdminUser(currentUser)) return getBusinessLogsDirect();
  const db = await readBusinessDb();
  return filterWarehouseScopedLogs(db.logs || [], db, currentUser)
    .sort((a, b) => new Date(b.operateTime || 0).getTime() - new Date(a.operateTime || 0).getTime())
    .slice(0, 200);
}

export async function listWarningConfigs(currentUser = null) {
  const db = await readBusinessDb();
  return filterWarehouseScopedRows(await listWarningConfigsDirect(), db, currentUser);
}

export async function saveWarningConfig(payload, currentUser = null) {
  const db = await readBusinessDb();
  assertWarehouseDataAccess(db, currentUser, payload.warehouseCode, "维护");
  return saveWarningConfigDirect(payload);
}

export async function deleteWarningConfig(id, currentUser = null) {
  const db = await readBusinessDb();
  const row = (await listWarningConfigsDirect()).find((item) => Number(item.id) === Number(id));
  if (!row) throw new HttpError(404, "预警配置不存在");
  assertWarehouseDataAccess(db, currentUser, row.warehouseCode, "删除");
  return deleteWarningConfigDirect(id);
}

export async function runWarningScan(options = {}, currentUser = null) {
  const db = await readBusinessDb();
  const scopedCodes = warehouseDataScope(db, currentUser);
  if (scopedCodes === null) return runWarningScanDirect(options);
  if (!scopedCodes.size) {
    throw new HttpError(403, "当前账号未配置负责库房，无法执行预警扫描");
  }
  return runWarningScanDirect({ ...options, warehouseCodes: Array.from(scopedCodes) });
}

export async function listWarningRecords(query = {}, currentUser = null) {
  const db = await readBusinessDb();
  return filterWarehouseScopedRows(await listWarningRecordsDirect(query), db, currentUser);
}

export async function handleWarningRecord(id, payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  const row = (await listWarningRecordsDirect({})).find((item) => Number(item.id) === Number(id));
  if (!row) throw new HttpError(404, "预警记录不存在");
  assertWarehouseDataAccess(db, currentUser, row.warehouseCode, "处理");
  return handleWarningRecordDirect(id, payload);
}

export async function deleteWarningRecord(id, currentUser = null) {
  const db = await readBusinessDb();
  const row = (await listWarningRecordsDirect({})).find((item) => Number(item.id) === Number(id));
  if (!row) throw new HttpError(404, "预警记录不存在");
  assertWarehouseDataAccess(db, currentUser, row.warehouseCode, "删除");
  return deleteWarningRecordDirect(id);
}

export async function runOneClickCheck(payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  const scopedCodes = warehouseDataScope(db, currentUser);
  let scopedPayload = { ...payload };
  if (scopedCodes !== null) {
    if (scopedPayload.scope === "all") {
      if (scopedCodes.size !== 1) {
        throw new HttpError(403, "当前账号需选择负责库房后再执行核查");
      }
      scopedPayload = { ...scopedPayload, scope: "warehouse", warehouseCode: Array.from(scopedCodes)[0] };
    } else {
      assertWarehouseDataAccess(db, currentUser, scopedPayload.warehouseCode, "核查");
    }
  }
  return runOneClickCheckDirect(scopedPayload);
}

export async function listCheckReports(currentUser = null) {
  const db = await readBusinessDb();
  return filterWarehouseScopedRows(await listCheckReportsDirect(), db, currentUser, { excludeGlobal: true });
}

export async function runMonthlyAction(payload = {}, currentUser = null) {
  const db = await readBusinessDb();
  assertWarehouseDataAccess(db, currentUser, payload.warehouseCode, "执行月结操作");
  return runMonthlyActionDirect(payload, currentUser);
}

export async function listMonthlyRecords(currentUser = null) {
  const db = await readBusinessDb();
  return filterWarehouseScopedRows(await listMonthlyRecordsDirect(), db, currentUser);
}

export async function getMonthlyReportPreview(id, currentUser = null) {
  const db = await readBusinessDb();
  const row = (await listMonthlyRecordsDirect()).find((item) => Number(item.id) === Number(id));
  if (!row) throw new HttpError(404, "月结记录不存在");
  assertWarehouseDataAccess(db, currentUser, row.warehouseCode, "查看");
  return getMonthlyReportPreviewDirect(id);
}

export async function downloadMonthlyReport(id, currentUser = null) {
  const db = await readBusinessDb();
  const row = (await listMonthlyRecordsDirect()).find((item) => Number(item.id) === Number(id));
  if (!row) throw new HttpError(404, "月结记录不存在");
  assertWarehouseDataAccess(db, currentUser, row.warehouseCode, "下载");
  return downloadMonthlyReportDirect(id);
}
