import { HttpError } from "../utils/httpError.js";
import { nextId, readBusinessDb, writeBusinessDb } from "../repositories/businessRepository.js";
import {
  getBusinessLogsDirect,
  getBusinessOverviewDirect,
  deleteWarningConfigDirect,
  hasDirectOrderModule,
  handleWarningRecordDirect,
  listCheckReportsDirect,
  listMonthlyRecordsDirect,
  listDirectOrderSnapshots,
  listWarningConfigsDirect,
  listWarningRecordsDirect,
  runMonthlyActionDirect,
  runOneClickCheckDirect,
  runWarningScanDirect,
  saveWarningConfigDirect,
  syncOrderSnapshotToDb,
} from "./businessDirectService.js";
import { listTemplates as listPrdTemplates } from "./prdService.js";
import { getWorkflow as getPersistedWorkflow, saveWorkflow as savePersistedWorkflow } from "./workflowService.js";

const STATUS_LABELS = {
  draft: "Draft",
  approving: "Approving",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
  inventorySyncError: "Inventory Sync Error",
  countedPendingApproval: "Counted Pending Approval",
};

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
  lossOrder: "operation-loss",
  overflowOrder: "operation-overflow",
};

function nowISO() {
  return new Date().toISOString();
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

function toTrimmed(value) {
  return String(value ?? "").trim();
}

function normalizeText(value, max, fieldName, required = false) {
  const text = toTrimmed(value);
  if (required && !text) throw new HttpError(400, `${fieldName} is required`);
  if (text.length > max) throw new HttpError(400, `${fieldName} must be at most ${max} characters`);
  return text;
}

function parseDateOnly(value, fieldName) {
  const text = toTrimmed(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new HttpError(400, `${fieldName} must be a valid date`);
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new HttpError(400, `${fieldName} must be a valid date`);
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
  if (!meta) throw new HttpError(404, "Module not found");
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

function createOrderNo(prefix, items) {
  return `${prefix}${dayToken()}${String(activeItems(items).length + 1).padStart(4, "0")}`;
}

function materialMap(db) {
  return new Map((db.materials || []).map((item) => [item.code, item]));
}

function supplierMap(db) {
  return new Map((db.suppliers || []).map((item) => [item.code, item]));
}

function warehouseMap(db) {
  return new Map((db.warehouses || []).map((item) => [item.code, item]));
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

function listByFilters(items, query) {
  const keyword = toTrimmed(query.keyword).toLowerCase();
  const status = toTrimmed(query.status);
  return activeItems(items).filter((item) => {
    if (status && item.status !== status) return false;
    if (!keyword) return true;
    return JSON.stringify(item).toLowerCase().includes(keyword);
  });
}

function summarize(lines, quantityKey = "quantity", amountKey = "amount") {
  return {
    totalQuantity: round2(lines.reduce((sum, line) => sum + Number(line[quantityKey] || 0), 0)),
    totalAmount: round2(lines.reduce((sum, line) => sum + Number(line[amountKey] || 0), 0)),
  };
}

function ensureEditable(order) {
  if (!["draft", "rejected"].includes(order.status)) {
    throw new HttpError(400, "Order is already in downstream flow and cannot be edited");
  }
}

function getWorkflow(db, moduleKey) {
  const workflow = db.workflows?.[moduleKey];
  if (!Array.isArray(workflow) || workflow.length === 0) {
    throw new HttpError(400, `Workflow for ${moduleKey} is not configured`);
  }
  return workflow;
}

function buildApprovalRecords(approvals, orderId, workflow) {
  for (const node of workflow) {
    approvals.push({
      id: nextId(approvals),
      orderId,
      approvalNode: Number(node.node),
      nodeName: node.name,
      approvers: [...(node.approvers || [])],
      approvalMode: node.mode || "serial",
      approvalResult: "",
      rejectReason: "",
      approvalTime: "",
      active: Number(node.node) === Number(workflow[0].node) ? 1 : 0,
      actor: "",
    });
  }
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
  if (next) next.active = 1;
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
    const amount = line.amount == null ? round2(quantity * unitPrice) : round2(line.amount);
    if (!(quantity > 0)) throw new HttpError(400, `Line ${index + 1} quantity must be greater than 0`);
    if (!(unitPrice > 0)) throw new HttpError(400, `Line ${index + 1} unit price must be greater than 0`);
    if (!(amount > 0)) throw new HttpError(400, `Line ${index + 1} amount must be greater than 0`);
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

function enrichInventoryChangeLines(lines, materials, mode) {
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, "Missing required line items");
  return lines.map((line, index) => {
    const material = materials.get(line.materialCode);
    if (!material || material.enabled !== 1) throw new HttpError(400, "Selected material is invalid or disabled");
    const stockQuantity = round2(Number(line.stockQuantity ?? material.stockQty));
    const quantity = Number(line.quantity);
    const unitPrice = round2(line.unitPrice ?? inventoryPrice(material) ?? material.price);
    const amount = line.amount == null ? round2(quantity * unitPrice) : round2(line.amount);
    if (!(quantity > 0)) throw new HttpError(400, `Line ${index + 1} quantity must be greater than 0`);
    if (!(unitPrice > 0)) throw new HttpError(400, `Line ${index + 1} unit price must be greater than 0`);
    if (mode === "out" && quantity > stockQuantity) {
      throw new HttpError(400, `Line ${index + 1} quantity exceeds current stock`);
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
}

function enrichStockCheckLines(lines, materials) {
  if (!Array.isArray(lines) || lines.length === 0) throw new HttpError(400, "Missing required line items");
  return lines.map((line, index) => {
    const material = materials.get(line.materialCode);
    if (!material || material.enabled !== 1) throw new HttpError(400, "Selected material is invalid or disabled");
    const bookQuantity = round2(Number(line.bookQuantity ?? material.stockQty));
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

function validatePurchase(db, payload) {
  const mode = validateMode("purchase", payload.mode);
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode, 30, "Supplier", true));
  if (parseDateOnly(payload.arrivalDeadline, "Arrival deadline") <= startOfTodayUtc()) {
    throw new HttpError(400, "Arrival deadline must be later than today");
  }
  if (mode === "fromRequisition") {
    const related = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedRequisitionNo));
    if (!related || ["completed", "cancelled"].includes(related.status)) {
      throw new HttpError(400, "Related requisition is invalid for purchase reference");
    }
  }
  return {
    mode,
    purchaseDept: normalizeText(payload.purchaseDept, 50, "Purchase department", true),
    purchaseUser: normalizeText(payload.purchaseUser, 50, "Purchase user", true),
    supplierCode: supplier.code,
    contactInfo: normalizeText(payload.contactInfo || supplier.contactInfo || "", 20, "Contact info", true),
    arrivalDeadline: toTrimmed(payload.arrivalDeadline),
    relatedRequisitionNo: normalizeText(payload.relatedRequisitionNo, 30, "Related requisition no"),
    remark: normalizeText(payload.remark, 100, "Purchase remark"),
    lines: enrichStandardLines(payload.lines, materialMap(db), { minQuantityFromRequested: mode === "fromRequisition" }),
  };
}

function validateRequisition(db, payload) {
  const mode = validateMode("requisition", payload.mode);
  if (["clone", "fromHistory"].includes(mode)) {
    const source = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedHistoryNo));
    if (!source) throw new HttpError(400, "Related history requisition does not exist");
  }
  parseDateOnly(payload.requestTime, "Request date");
  return {
    mode,
    requisitionType: normalizeText(payload.requisitionType, 30, "Requisition type", true),
    requestDept: normalizeText(payload.requestDept, 50, "Request department", true),
    parentWarehouse: normalizeText(payload.parentWarehouse, 50, "Parent warehouse", true),
    requestUser: normalizeText(payload.requestUser, 50, "Request user", true),
    requestTime: toTrimmed(payload.requestTime),
    relatedHistoryNo: normalizeText(payload.relatedHistoryNo, 30, "Related history no"),
    remark: normalizeText(payload.remark, 100, "Requisition remark"),
    lines: enrichStandardLines(payload.lines, materialMap(db)),
  };
}

function validateStockIn(db, payload) {
  const mode = validateMode("stockIn", payload.mode);
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode, 30, "Supplier", true));
  parseDateOnly(payload.inboundTime, "Inbound date");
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
    receiver: normalizeText(payload.receiver, 50, "Receiver"),
    deliveryNo: normalizeText(payload.deliveryNo, 30, "Delivery no"),
    inboundTime: toTrimmed(payload.inboundTime),
    relatedPurchaseNo: normalizeText(payload.relatedPurchaseNo, 30, "Related purchase no"),
    remark: normalizeText(payload.remark, 100, "Stock-in remark"),
    lines: enrichStandardLines(payload.lines, materialMap(db)),
  };
}

function validateStockOut(db, payload) {
  const mode = validateMode("stockOut", payload.mode);
  if (mode === "fromRequisition") {
    const related = activeItems(db.requisitions).find((item) => item.orderNo === toTrimmed(payload.relatedRequisitionNo));
    if (!related) throw new HttpError(400, "Related requisition does not exist");
  }
  if (mode === "fromStockIn") {
    const related = activeItems(db.stockIns).find((item) => item.orderNo === toTrimmed(payload.relatedStockInNo));
    if (!related) throw new HttpError(400, "Related stock-in order does not exist");
  }
  parseDateOnly(payload.outboundTime, "Outbound date");
  return {
    mode,
    outboundType: normalizeText(payload.outboundType, 30, "Outbound type", true),
    useDept: normalizeText(payload.useDept, 50, "Use department", true),
    useUser: normalizeText(payload.useUser, 50, "Use user", true),
    outboundTime: toTrimmed(payload.outboundTime),
    relatedRequisitionNo: normalizeText(payload.relatedRequisitionNo, 30, "Related requisition no"),
    relatedStockInNo: normalizeText(payload.relatedStockInNo, 30, "Related stock-in no"),
    remark: normalizeText(payload.remark, 100, "Stock-out remark"),
    lines: enrichInventoryChangeLines(payload.lines, materialMap(db), "out"),
  };
}

function validateStockCheck(db, payload) {
  warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  parseDateOnly(payload.checkDate, "Check date");
  return {
    mode: "manual",
    checkNo: normalizeText(payload.checkNo, 20, "Check no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    checkDate: toTrimmed(payload.checkDate),
    checker: normalizeText(payload.checker, 20, "Checker", true),
    remark: normalizeText(payload.remark, 100, "Check remark"),
    lines: enrichStockCheckLines(payload.lines, materialMap(db)),
  };
}

function validateReturnOrder(db, payload) {
  const mode = validateMode("returnOrder", payload.mode);
  const supplier = supplierRequired(db, normalizeText(payload.supplierCode, 30, "Supplier", true));
  warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  parseDateOnly(payload.returnDate, "Return date");
  let relatedStockIn = null;
  if (mode === "fromStockIn") {
    relatedStockIn = activeItems(db.stockIns).find((item) => item.orderNo === toTrimmed(payload.relatedStockInNo));
    if (!relatedStockIn || relatedStockIn.status !== "approved") {
      throw new HttpError(400, "Related stock-in cannot be referenced");
    }
  }
  const lines = enrichInventoryChangeLines(payload.lines, materialMap(db), "in").map((line) => {
    if (mode === "fromStockIn") {
      const sourceLine = (relatedStockIn.lines || []).find((item) => item.materialCode === line.materialCode);
      const returned = Number(sourceLine?.returnedQuantity || 0);
      const inboundQty = Number(sourceLine?.quantity || 0);
      if (!sourceLine || Number(line.quantity) + returned > inboundQty) {
        throw new HttpError(400, "Return quantity exceeds available referenced stock-in quantity");
      }
    }
    return line;
  });
  return {
    mode,
    returnNo: normalizeText(payload.returnNo, 20, "Return no"),
    supplierCode: supplier.code,
    purchaseDept: normalizeText(payload.purchaseDept, 50, "Purchase department", true),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    returnPerson: normalizeText(payload.returnPerson, 20, "Return person", true),
    returnDate: toTrimmed(payload.returnDate),
    relatedStockInNo: normalizeText(payload.relatedStockInNo, 30, "Related stock-in no"),
    remark: normalizeText(payload.remark, 100, "Return remark"),
    lines,
  };
}

function validateLossOrder(db, payload) {
  warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  parseDateOnly(payload.lossDate, "Loss date");
  return {
    mode: "manual",
    lossNo: normalizeText(payload.lossNo, 20, "Loss no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    lossDate: toTrimmed(payload.lossDate),
    lossPerson: normalizeText(payload.lossPerson, 20, "Loss person", true),
    reason: normalizeText(payload.reason, 100, "Loss reason", true),
    remark: normalizeText(payload.remark, 100, "Loss remark"),
    lines: enrichInventoryChangeLines(payload.lines, materialMap(db), "out"),
  };
}

function validateOverflowOrder(db, payload) {
  warehouseRequired(db, normalizeText(payload.warehouseCode, 20, "Warehouse code", true));
  parseDateOnly(payload.overflowDate, "Overflow date");
  return {
    mode: "manual",
    overflowNo: normalizeText(payload.overflowNo, 20, "Overflow no"),
    warehouseCode: normalizeText(payload.warehouseCode, 20, "Warehouse code", true),
    overflowDate: toTrimmed(payload.overflowDate),
    overflowPerson: normalizeText(payload.overflowPerson, 20, "Overflow person", true),
    reason: normalizeText(payload.reason, 100, "Overflow reason", true),
    remark: normalizeText(payload.remark, 100, "Overflow remark"),
    lines: enrichInventoryChangeLines(payload.lines, materialMap(db), "in"),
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
  throw new HttpError(404, "Module not found");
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
  const differenceAmount = round2(data.lines.reduce((sum, line) => sum + Number(line.diffAmount || 0), 0));
  const order = { id: nextId(db.stockChecks), moduleKey: "stockCheck", orderNo: data.checkNo || createOrderNo("PD", db.stockChecks), status: payload.status || "draft", deleteFlag: 0, createTime: nowISO(), updateTime: nowISO(), timeline: [], totalQuantity: data.lines.length, totalAmount: differenceAmount, differenceAmount, ...data };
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
    const order = createStockOutOrderInternal(db, { mode: "fromRequisition", outboundType: "requisition", useDept: requisition.requestDept, useUser: requisition.requestUser, outboundTime: todayText(), relatedRequisitionNo: requisition.orderNo, lines: stockOutLines, status: "draft" }, actor);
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
  throw new HttpError(404, "Module not found");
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
    applyInventoryIn(db, order, actor, "returnOrder");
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
      result.push({ moduleKey, orderNo: item.orderNo, status: item.status, reason: "Uncompleted business exists" });
    }
  }
  return result;
}

export async function getBusinessOverview() {
  return getBusinessOverviewDirect();
}

export async function getModuleWorkflow(moduleKey) {
  return getPersistedWorkflow("business", moduleKey);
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
    }))
  );
}

export async function listOrders(moduleKey, query = {}) {
  if (hasDirectOrderModule(moduleKey)) {
    return listDirectOrderSnapshots(moduleKey, query);
  }
  const db = await readBusinessDb();
  const { orders } = getBuckets(db, moduleKey);
  return listByFilters(orders, query);
}

export async function getOrderDetail(moduleKey, id) {
  const db = await readBusinessDb();
  const { orders } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "Order not found");
  return order;
}

export async function createOrder(moduleKey, payload) {
  const db = await readBusinessDb();
  const actor = payload.actor || "system";
  const order = createModuleOrder(db, moduleKey, payload, actor);
  const { approvals } = getBuckets(db, moduleKey);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function updateOrder(moduleKey, id, payload) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const index = orders.findIndex((item) => Number(item.id) === Number(id) && item.deleteFlag !== 1);
  if (index < 0) throw new HttpError(404, "Order not found");
  ensureEditable(orders[index]);
  const normalized = normalizePayload(moduleKey, db, { ...orders[index], ...payload });
  const summary =
    moduleKey === "stockCheck"
      ? {
          totalQuantity: normalized.lines.length,
          totalAmount: round2(normalized.lines.reduce((sum, line) => sum + Number(line.diffAmount || 0), 0)),
          differenceAmount: round2(normalized.lines.reduce((sum, line) => sum + Number(line.diffAmount || 0), 0)),
        }
      : summarize(normalized.lines);
  orders[index] = { ...orders[index], ...normalized, ...summary, updateTime: nowISO() };
  appendTimeline(orders[index], orders[index].status, "Order updated", payload.actor || "system");
  logOperation(db, "updateOrder", moduleKey, orders[index].id, orders[index].orderNo, payload.actor || "system");
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, orders[index], getOrderApprovals(approvals, orders[index].id));
  return orders[index];
}

export async function deleteOrder(moduleKey, id) {
  const db = await readBusinessDb();
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "Order not found");
  ensureEditable(order);
  order.deleteFlag = 1;
  order.status = "cancelled";
  order.updateTime = nowISO();
  appendTimeline(order, "cancelled", "Order deleted", "system");
  logOperation(db, "deleteOrder", moduleKey, order.id, order.orderNo, "system");
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function submitOrder(moduleKey, id, payload = {}) {
  const db = await readBusinessDb();
  const actor = payload.actor || "system";
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "Order not found");
  if (!["draft", "rejected"].includes(order.status)) throw new HttpError(400, "Current status does not allow submit");
  if (moduleKey === "stockCheck" && !(order.lines || []).every((line) => line.actualQuantity != null && line.actualPrice != null)) {
    throw new HttpError(400, "Stock check actual quantity and price must be completed before submit");
  }
  for (const approval of approvals.filter((item) => Number(item.orderId) === Number(order.id))) approval.active = 0;
  buildApprovalRecords(approvals, order.id, getWorkflow(db, moduleKey));
  order.status = "approving";
  order.updateTime = nowISO();
  appendTimeline(order, "approving", "Submitted to workflow", actor);
  logOperation(db, "submitOrder", moduleKey, order.id, order.orderNo, actor);
  await writeBusinessDb(db);
  await syncOrderSnapshotToDb(moduleKey, order, getOrderApprovals(approvals, order.id));
  return order;
}

export async function approveOrder(moduleKey, id, payload = {}) {
  const db = await readBusinessDb();
  const actor = payload.actor || "manager_1";
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "Order not found");
  if (order.status !== "approving") throw new HttpError(400, "Current status does not allow approval");
  const currentApproval = nextPendingApproval(approvals, order.id);
  if (!currentApproval) throw new HttpError(400, "No active approval task found");
  if (!currentApproval.approvers.includes(actor)) throw new HttpError(403, "Actor is not assigned to current approval node");
  currentApproval.approvalResult = "approved";
  currentApproval.approvalTime = nowISO();
  currentApproval.actor = actor;
  currentApproval.active = 0;
  const nextApproval = activateNextApproval(approvals, order.id, currentApproval.approvalNode);
  if (nextApproval) {
    appendTimeline(order, "approving", `Node ${currentApproval.approvalNode} approved`, actor);
  } else {
    order.status = "approved";
    appendTimeline(order, "approved", payload.comment || "Approved", actor);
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

export async function rejectOrder(moduleKey, id, payload = {}) {
  const db = await readBusinessDb();
  const actor = payload.actor || "manager_1";
  const { orders, approvals } = getBuckets(db, moduleKey);
  const order = activeItems(orders).find((item) => Number(item.id) === Number(id));
  if (!order) throw new HttpError(404, "Order not found");
  if (order.status !== "approving") throw new HttpError(400, "Current status does not allow rejection");
  const reason = normalizeText(payload.reason, 50, "Reject reason", true);
  const currentApproval = nextPendingApproval(approvals, order.id);
  if (!currentApproval) throw new HttpError(400, "No active approval task found");
  if (!currentApproval.approvers.includes(actor)) throw new HttpError(403, "Actor is not assigned to current approval node");
  currentApproval.approvalResult = "rejected";
  currentApproval.rejectReason = reason;
  currentApproval.approvalTime = nowISO();
  currentApproval.actor = actor;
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
  if (!order) throw new HttpError(404, "Order not found");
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
  return {
    moduleKey,
    format: query.format || "excel",
    fileName: `${moduleKey}_${Date.now()}.${query.format === "pdf" ? "pdf" : "xlsx"}`,
    rows,
  };
}

export async function getPrintTemplates(moduleKey) {
  getModuleMeta(moduleKey);
  const moduleMeta = MODULE_TEMPLATE_META[moduleKey] || { label: moduleKey };
  const templateType = MODULE_TEMPLATE_TYPE_MAP[moduleKey];
  const sharedTemplates = templateType
    ? (await listPrdTemplates("report-center"))
        .filter((item) => (item.templateType || item.content?.reportType) === templateType)
        .map((item) => ({
          key: `report-center:${item.id}`,
          name: item.templateName,
          type: item.isDefault === 1 ? "default" : "custom",
          scope: "report-center",
          isDefault: item.isDefault === 1,
        }))
    : [];
  const defaultTemplate = {
    key: `${moduleKey}-default`,
    name: `${moduleMeta.label}默认模板`,
    type: "default",
    scope: "system",
    isDefault: sharedTemplates.length === 0,
  };
  return [defaultTemplate, ...sharedTemplates];
}

export async function printOrders(moduleKey, payload = {}) {
  const db = await readBusinessDb();
  const { orders } = getBuckets(db, moduleKey);
  const templates = await getPrintTemplates(moduleKey);
  const templateKey = toTrimmed(payload.templateKey) || templates[0]?.key;
  const template = templates.find((item) => item.key === templateKey);
  if (!template) throw new HttpError(400, "Print template not found");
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
    if (!order) throw new HttpError(404, "Selected order not found");
  }
  const rows = scope === "selected"
    ? (order ? [order] : [])
    : scope === "currentPage" && Array.isArray(payload.orderIds) && payload.orderIds.length
      ? activeItems(orders).filter((item) => payload.orderIds.map((id) => Number(id)).includes(Number(item.id)))
      : activeItems(orders);
  return {
    moduleKey,
    templateKey: template.key,
    templateName: template.name,
    orientation,
    paperSize,
    margin,
    scope,
    action,
    rowCount: rows.length,
    orderId: order?.id || null,
    orderNo: order?.orderNo || "",
    previewUrl: `/mock-preview/${moduleKey}/${Date.now()}`,
    printable: true,
    generatedAt: nowISO(),
  };
}

export async function downloadTemplate(moduleKey, query = {}) {
  getModuleMeta(moduleKey);
  const moduleMeta = MODULE_TEMPLATE_META[moduleKey] || { label: moduleKey };
  return {
    moduleKey,
    templateType: toTrimmed(query.templateType) || "import",
    fileName: `${moduleKey}_${query.templateType === "print" ? "print-template" : "import-template"}.xlsx`,
    templateName: `${moduleMeta.label}${query.templateType === "print" ? "打印模板" : "导入模板"}`,
    downloadedAt: nowISO(),
  };
}

export async function getBusinessLogs() {
  return getBusinessLogsDirect();
}

export async function listWarningConfigs() {
  return listWarningConfigsDirect();
}

export async function saveWarningConfig(payload) {
  return saveWarningConfigDirect(payload);
}

export async function deleteWarningConfig(id) {
  return deleteWarningConfigDirect(id);
}

export async function runWarningScan() {
  return runWarningScanDirect();
}

export async function listWarningRecords(query = {}) {
  return listWarningRecordsDirect(query);
}

export async function handleWarningRecord(id, payload = {}) {
  return handleWarningRecordDirect(id, payload);
}

export async function runOneClickCheck(payload = {}) {
  return runOneClickCheckDirect(payload);
}

export async function listCheckReports() {
  return listCheckReportsDirect();
}

export async function runMonthlyAction(payload = {}) {
  return runMonthlyActionDirect(payload);
}

export async function listMonthlyRecords() {
  return listMonthlyRecordsDirect();
}
