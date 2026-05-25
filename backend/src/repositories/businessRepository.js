import models, { sequelize } from "../models/index.js";
import { listWorkflowMap } from "../services/workflowService.js";
import { syncOrderSnapshotToDb } from "../services/businessDirectService.js";

const {
  MaterialArchive,
  MaterialCategory,
  EnterpriseArchive,
  FirstWarehouseArchive,
  InventoryOpening,
  InventoryChangeLog,
  WarehouseMonthlyRecord,
  StockWarningConfig,
  SysOrg,
  SysOperationLog,
  SysRole,
  SysUser,
  SysUserRole,
  AppOrderTimeline,
  AppOrderRouteResult,
  ProcurementOrder,
  ProcurementApproval,
  ProcurementOrderDetail,
  DepartmentMaterialApply,
  DepartmentApplyApproval,
  DepartmentMaterialApplyDetail,
  FirstWarehouseInbound,
  FirstWarehouseInboundApproval,
  FirstWarehouseInboundDetail,
  FirstWarehouseOutbound,
  FirstWarehouseOutboundApproval,
  FirstWarehouseOutboundDetail,
  FirstWarehouseCheckMain,
  FirstWarehouseCheckApproval,
  FirstWarehouseCheckDetail,
  FirstWarehouseReturnMain,
  FirstWarehouseReturnApproval,
  FirstWarehouseReturnDetail,
  FirstWarehouseReturnInboundRel,
  FirstWarehouseLossMain,
  FirstWarehouseLossApproval,
  FirstWarehouseLossDetail,
  FirstWarehouseOverplusMain,
  FirstWarehouseOverplusApproval,
  FirstWarehouseOverplusDetail,
} = models;

const ORDER_SPECS = {
  purchase: {
    orderKey: "purchaseOrders",
    approvalKey: "purchaseApprovals",
    model: ProcurementOrder,
    detailModel: ProcurementOrderDetail,
    approvalModel: ProcurementApproval,
    orderNoField: "order_no",
    idField: "order_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "purchase",
        orderNo: row.order_no,
        mode: row.purchase_mode || "manual",
        purchaseDept: row.purchase_dept,
        purchaseUser: row.purchase_user,
        supplierCode: row.supplier_code,
        contactInfo: row.contact_info,
        arrivalDeadline: toIso(row.arrival_deadline).slice(0, 10),
        relatedRequisitionNo: row.related_apply_no,
        remark: row.remark || "",
        status: row.order_status || "draft",
        totalQuantity: round2(lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0)),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.purchase_quantity || 0),
        unitPrice: Number(row.unit_price || 0),
        amount: Number(row.amount || 0),
        remark: row.remark || "",
      };
    },
  },
  requisition: {
    orderKey: "requisitions",
    approvalKey: "requisitionApprovals",
    model: DepartmentMaterialApply,
    detailModel: DepartmentMaterialApplyDetail,
    approvalModel: DepartmentApplyApproval,
    orderNoField: "apply_no",
    idField: "apply_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "requisition",
        orderNo: row.apply_no,
        mode: row.apply_mode || "manual",
        requisitionType: row.apply_type,
        requestDept: row.dept_code,
        parentWarehouse: row.parent_warehouse_code,
        requestUser: row.apply_user,
        requestTime: toIso(row.apply_time).slice(0, 10),
        relatedHistoryNo: row.related_history_no,
        remark: row.remark || "",
        status: row.apply_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: round2(lines.reduce((sum, line) => sum + Number(line.amount || 0), 0)),
        routeResult: [],
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.apply_quantity || 0),
        unitPrice: Number(row.unit_price || 0),
        amount: Number(row.amount || 0),
        remark: row.remark || "",
      };
    },
  },
  stockIn: {
    orderKey: "stockIns",
    approvalKey: "stockInApprovals",
    model: FirstWarehouseInbound,
    detailModel: FirstWarehouseInboundDetail,
    approvalModel: FirstWarehouseInboundApproval,
    orderNoField: "inbound_no",
    idField: "inbound_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "stockIn",
        orderNo: row.inbound_no,
        mode: row.inbound_mode || "manual",
        purchaseDept: row.purchase_dept,
        storekeeper: row.storekeeper,
        purchaser: row.purchaser,
        supplierCode: row.supplier_code,
        warehouseCode: row.warehouse_code,
        receiver: row.receiver,
        deliveryNo: row.delivery_no,
        inboundTime: toIso(row.inbound_time).slice(0, 10),
        relatedPurchaseNo: row.related_purchase_no,
        remark: row.remark || "",
        status: row.inbound_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.inbound_quantity || 0),
        unitPrice: Number(row.unit_price || 0),
        amount: Number(row.amount || 0),
        remark: row.remark || "",
      };
    },
  },
  stockOut: {
    orderKey: "stockOuts",
    approvalKey: "stockOutApprovals",
    model: FirstWarehouseOutbound,
    detailModel: FirstWarehouseOutboundDetail,
    approvalModel: FirstWarehouseOutboundApproval,
    orderNoField: "outbound_no",
    idField: "outbound_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "stockOut",
        orderNo: row.outbound_no,
        mode: row.outbound_mode || "manual",
        outboundType: row.outbound_type,
        useDept: row.use_dept,
        useUser: row.use_user,
        warehouseCode: row.warehouse_code,
        outboundTime: toIso(row.outbound_time).slice(0, 10),
        relatedRequisitionNo: row.related_apply_no,
        relatedStockInNo: row.related_inbound_no,
        remark: row.remark || "",
        status: row.outbound_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.outbound_quantity || 0),
        unitPrice: Number(row.unit_price || 0),
        amount: Number(row.amount || 0),
        remark: row.remark || "",
      };
    },
  },
  stockCheck: {
    orderKey: "stockChecks",
    approvalKey: "stockCheckApprovals",
    model: FirstWarehouseCheckMain,
    detailModel: FirstWarehouseCheckDetail,
    approvalModel: FirstWarehouseCheckApproval,
    orderNoField: "check_no",
    idField: "check_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "stockCheck",
        orderNo: row.check_no,
        mode: "manual",
        checkNo: row.check_no,
        warehouseCode: row.warehouse_code,
        checkDate: toIso(row.check_date).slice(0, 10),
        checker: row.checker,
        remark: row.remark || "",
        status: row.check_status || "draft",
        checkResult: aggregateCheckResult(lines),
        totalQuantity: stockCheckQuantityTotal(lines),
        totalAmount: Number(row.difference_total_amount || 0),
        differenceAmount: Number(row.difference_total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        bookQuantity: Number(row.book_quantity || 0),
        bookPrice: Number(row.book_price || 0),
        bookAmount: Number(row.book_amount || 0),
        actualQuantity: row.actual_quantity == null ? null : Number(row.actual_quantity),
        actualPrice: row.actual_price == null ? null : Number(row.actual_price),
        actualAmount: row.actual_amount == null ? null : Number(row.actual_amount),
        diffQuantity: row.diff_quantity == null ? null : Number(row.diff_quantity),
        diffAmount: row.diff_amount == null ? null : Number(row.diff_amount),
        result: row.check_result || "unCounted",
        remark: row.remark || "",
      };
    },
  },
  returnOrder: {
    orderKey: "returnOrders",
    approvalKey: "returnApprovals",
    model: FirstWarehouseReturnMain,
    detailModel: FirstWarehouseReturnDetail,
    approvalModel: FirstWarehouseReturnApproval,
    orderNoField: "return_no",
    idField: "return_id",
    relationModel: FirstWarehouseReturnInboundRel,
    fromRow(row, lines, context = {}) {
      const relatedStockInNo = context.relatedStockInNo || "";
      return {
        id: row.id,
        moduleKey: "returnOrder",
        orderNo: row.return_no,
        mode: relatedStockInNo ? "fromStockIn" : "manual",
        returnNo: row.return_no,
        supplierCode: row.supplier_code,
        purchaseDept: row.dept_code,
        warehouseCode: row.warehouse_code,
        returnPerson: row.return_person,
        returnDate: toIso(row.return_date).slice(0, 10),
        relatedStockInNo,
        remark: row.remark || "",
        status: row.return_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.return_quantity || 0),
        unitPrice: Number(row.return_price || 0),
        amount: Number(row.return_amount || 0),
        stockQuantity: Number(row.stock_quantity || 0),
        remark: row.remark || "",
      };
    },
  },
  lossOrder: {
    orderKey: "lossOrders",
    approvalKey: "lossApprovals",
    model: FirstWarehouseLossMain,
    detailModel: FirstWarehouseLossDetail,
    approvalModel: FirstWarehouseLossApproval,
    orderNoField: "loss_no",
    idField: "loss_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "lossOrder",
        orderNo: row.loss_no,
        mode: "manual",
        lossNo: row.loss_no,
        warehouseCode: row.warehouse_code,
        lossDate: toIso(row.loss_date).slice(0, 10),
        lossPerson: row.loss_person,
        lossReason: row.loss_reason,
        reason: row.loss_reason,
        remark: row.remark || "",
        status: row.loss_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.loss_quantity || 0),
        unitPrice: Number(row.loss_price || 0),
        amount: Number(row.loss_amount || 0),
        stockQuantity: Number(row.stock_quantity || 0),
        remark: row.remark || "",
      };
    },
  },
  overflowOrder: {
    orderKey: "overflowOrders",
    approvalKey: "overflowApprovals",
    model: FirstWarehouseOverplusMain,
    detailModel: FirstWarehouseOverplusDetail,
    approvalModel: FirstWarehouseOverplusApproval,
    orderNoField: "overflow_no",
    idField: "overflow_id",
    fromRow(row, lines) {
      return {
        id: row.id,
        moduleKey: "overflowOrder",
        orderNo: row.overflow_no,
        mode: "manual",
        overflowNo: row.overflow_no,
        warehouseCode: row.warehouse_code,
        overflowDate: toIso(row.overflow_date).slice(0, 10),
        overflowPerson: row.overflow_person,
        overflowReason: row.overflow_reason,
        reason: row.overflow_reason,
        remark: row.remark || "",
        status: row.overflow_status || "draft",
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        lines,
        deleteFlag: row.delete_flag,
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapLine(row) {
      return {
        materialCode: row.material_code,
        materialName: row.material_name,
        specification: row.specification,
        unit: row.unit,
        quantity: Number(row.overflow_quantity || 0),
        unitPrice: Number(row.overflow_price || 0),
        amount: Number(row.overflow_amount || 0),
        stockQuantity: Number(row.stock_quantity || 0),
        remark: row.remark || "",
      };
    },
  },
};

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

const INVENTORY_APPROVED_STATUSES = new Set(["approved", "completed", "success", "closed", "已审核", "已完成", "已关闭"]);

function isInventoryApprovedStatus(value) {
  const text = String(value || "").trim();
  return INVENTORY_APPROVED_STATUSES.has(text) || INVENTORY_APPROVED_STATUSES.has(text.toLowerCase());
}

function stockCheckQuantityTotal(lines = []) {
  return round2(lines.reduce((sum, line) => sum + Number(line.actualQuantity ?? line.quantity ?? 0), 0));
}

function aggregateCheckResult(lines = []) {
  const results = new Set(lines.map((line) => line.result).filter(Boolean));
  if (!lines.length || !results.size || results.has("unCounted")) return "unCounted";
  if (results.size === 1 && results.has("normal")) return "normal";
  return "abnormal";
}

function flagAsNumber(value) {
  return value === true || Number(value) === 1 ? 1 : 0;
}

function mapWarehouseSummary(item) {
  const rawStatus = item.warehouse_status || "normal";
  return {
    code: item.warehouse_code,
    name: item.warehouse_name,
    manager: item.manager_user_id,
    status: rawStatus === "normal" ? "unclosed" : rawStatus,
    monthlyState: rawStatus === "normal" ? "unclosed" : rawStatus,
    lastMonthlyTime: toIso(item.last_monthly_time),
    sealUntil: toIso(item.seal_end_time),
    receiveConfirmFlag: flagAsNumber(item.receive_confirm_flag),
    monthlyAuthFlag: flagAsNumber(item.monthly_auth_flag),
    unfinishedRestrictFlag: flagAsNumber(item.unfinished_restrict_flag),
    userPermissionFlag: flagAsNumber(item.user_permission_flag),
    enabled: item.status,
  };
}

function nextId(items) {
  if (!Array.isArray(items) || items.length === 0) return 1;
  return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
}

function normalizeApprovalResult(value) {
  return value === "approved" || value === "rejected" ? value : "";
}

function resolveApprovalNodeState(node) {
  const approverStatuses = Array.isArray(node.approverStatuses) ? node.approverStatuses : [];
  const approvedStatuses = approverStatuses.filter((item) => item.approvalResult === "approved");
  const rejectedStatus = approverStatuses.find((item) => item.approvalResult === "rejected") || null;

  node.approvers = approverStatuses.map((item) => item.approver);
  node.pendingApprovers = approverStatuses.filter((item) => !item.approvalResult).map((item) => item.approver);
  node.active = 0;

  if (rejectedStatus) {
    node.approvalResult = "rejected";
    node.rejectReason = rejectedStatus.rejectReason || "";
    node.approvalTime = rejectedStatus.approvalTime || "";
    node.actor = rejectedStatus.actor || rejectedStatus.approver || "";
    return node;
  }

  const approved =
    node.approvalMode === "parallel"
      ? approverStatuses.length > 0 && approvedStatuses.length === approverStatuses.length
      : approvedStatuses.length > 0;

  if (approved) {
    const lastApproved = approvedStatuses
      .slice()
      .sort((a, b) => new Date(a.approvalTime || 0).getTime() - new Date(b.approvalTime || 0).getTime())
      .pop();
    node.approvalResult = "approved";
    node.rejectReason = "";
    node.approvalTime = lastApproved?.approvalTime || "";
    node.actor = lastApproved?.actor || lastApproved?.approver || "";
    return node;
  }

  node.approvalResult = "";
  node.rejectReason = "";
  node.approvalTime = "";
  node.actor = "";
  return node;
}

function groupApprovals(rows) {
  const grouped = new Map();
  for (const row of rows) {
    const nodeOrder = Number(row.node_order);
    const legacyNodeOrder = Number(row.approval_node);
    const resolvedNodeOrder = Number.isFinite(nodeOrder) && nodeOrder > 0
      ? nodeOrder
      : Number.isFinite(legacyNodeOrder) && legacyNodeOrder > 0
        ? legacyNodeOrder
        : 0;
    const groupKey = resolvedNodeOrder > 0
      ? `order:${resolvedNodeOrder}`
      : `legacy:${row.approval_node}`;
    const current = grouped.get(groupKey) || {
      id: row.id,
      approvalNode: resolvedNodeOrder,
      nodeName: row.node_name || String(row.approval_node || ""),
      approvers: [],
      approverStatuses: [],
      pendingApprovers: [],
      approvalMode: row.approval_mode || "serial",
      approvalTimeLimit: row.approval_time_limit == null ? null : Number(row.approval_time_limit),
      approvalResult: "",
      rejectReason: "",
      approvalTime: "",
      createTime: toIso(row.create_time),
      timeoutReminded: Number(row.timeout_reminded || 0),
      timeoutRemindTime: toIso(row.timeout_remind_time),
      active: 0,
      actor: "",
      sortOrder: resolvedNodeOrder > 0 ? resolvedNodeOrder : Number(row.id || 0),
    };
    current.approverStatuses.push({
      approver: row.approver,
      approvalResult: normalizeApprovalResult(row.approval_result),
      rejectReason: row.reject_reason || "",
      approvalTime: toIso(row.approval_time),
      timeoutReminded: Number(row.timeout_reminded || 0),
      timeoutRemindTime: toIso(row.timeout_remind_time),
      actor: normalizeApprovalResult(row.approval_result) ? row.approver : "",
    });
    grouped.set(groupKey, current);
  }

  const values = Array.from(grouped.values())
    .map((item) => resolveApprovalNodeState(item))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const nextPending = values.find((item) => !item.approvalResult);
  if (nextPending) nextPending.active = 1;
  return values.map(({ sortOrder, ...item }) => item);
}

function mapInventoryLogs(rows) {
  return rows.map((row) => ({
    id: row.id,
    materialCode: row.material_code,
    changeType: row.change_type,
    changeQuantity: Number(row.change_quantity || 0),
    changeAmount: Number(row.change_amount || 0),
    relatedOrderId: row.related_order_id,
    relatedOrderType: row.related_order_type,
    operateUser: row.operate_user,
    operateTime: toIso(row.operate_time),
  }));
}

function mapInventoryOpenings(rows) {
  return rows.map((row) => ({
    id: row.id,
    materialCode: row.material_code,
    warehouseCode: row.warehouse_code,
    openingQty: Number(row.opening_qty || 0),
    unit: row.unit || "",
    bizStatus: row.audit_status || "",
    deleteFlag: row.delete_flag,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
  }));
}

function mapSysLogs(rows) {
  return rows.map((row) => ({
    id: row.id,
    operateType: row.operate_type,
    targetType: row.target_type,
    targetId: row.target_id,
    operateContent: row.operate_content,
    actor: row.operate_user,
    operateTime: toIso(row.operate_time),
  }));
}

async function loadOrderBucket(moduleKey) {
  const spec = ORDER_SPECS[moduleKey];
  const [rows, detailRows, approvalRows, timelineRows, routeRows, relationRows] = await Promise.all([
    spec.model.findAll({ order: [["id", "ASC"]] }),
    spec.detailModel.findAll({ order: [["id", "ASC"]] }),
    spec.approvalModel.findAll({ order: [["id", "ASC"]] }),
    AppOrderTimeline.findAll({
      where: { scope: "business", module_key: moduleKey },
      order: [["event_time", "ASC"], ["id", "ASC"]],
    }),
    AppOrderRouteResult.findAll({
      where: { scope: "business", module_key: moduleKey },
      order: [["id", "ASC"]],
    }),
    spec.relationModel ? spec.relationModel.findAll({ order: [["id", "ASC"]] }) : Promise.resolve([]),
  ]);

  const detailMap = new Map();
  for (const row of detailRows) {
    const list = detailMap.get(row[spec.idField]) || [];
    list.push(spec.mapLine(row));
    detailMap.set(row[spec.idField], list);
  }

  const approvalMap = new Map();
  for (const row of approvalRows) {
    const list = approvalMap.get(row[spec.idField]) || [];
    list.push(row);
    approvalMap.set(row[spec.idField], list);
  }

  const relationMap = new Map();
  for (const row of relationRows || []) {
    if (!relationMap.has(row[spec.idField])) {
      relationMap.set(row[spec.idField], { relatedStockInNo: row.inbound_no || "" });
    }
  }

  const timelineMap = new Map();
  for (const row of timelineRows) {
    const list = timelineMap.get(row.order_no) || [];
    list.push({
      action: row.action,
      label: row.label || row.action,
      remark: row.remark || "",
      actor: row.actor || "system",
      time: toIso(row.event_time),
    });
    timelineMap.set(row.order_no, list);
  }

  const routeMap = new Map();
  for (const row of routeRows) {
    const list = routeMap.get(row.source_order_no) || [];
    list.push({
      type: row.target_type,
      orderNo: row.target_order_no,
      status: row.target_status || "",
    });
    routeMap.set(row.source_order_no, list);
  }

  const orders = rows.map((row) => {
    const order = spec.fromRow(row, detailMap.get(row.id) || [], relationMap.get(row.id) || {});
    order.timeline = timelineMap.get(order.orderNo) || [];
    order.routeResult = routeMap.get(order.orderNo) || [];
    return order;
  });

  const approvals = rows.flatMap((row) =>
    groupApprovals(approvalMap.get(row.id) || []).map((item) => ({
      ...item,
      orderId: row.id,
    }))
  );

  return {
    orders,
    approvals,
  };
}

function buildMaterialRows(materials, openings, changeLogs) {
  const openingMap = new Map();
  for (const row of openings) {
    if (!isInventoryApprovedStatus(row.audit_status)) continue;
    const current = openingMap.get(row.material_code) || { qty: 0, amount: 0 };
    current.qty += Number(row.opening_qty || 0);
    current.amount += Number(row.opening_qty || 0) * Number(materials.get(row.material_code)?.reference_price || 0);
    openingMap.set(row.material_code, current);
  }

  const changeMap = new Map();
  for (const row of changeLogs) {
    const current = changeMap.get(row.material_code) || { qty: 0, amount: 0 };
    current.qty += Number(row.change_quantity || 0);
    current.amount += Number(row.change_amount || 0);
    changeMap.set(row.material_code, current);
  }

  return Array.from(materials.values()).map((item) => {
    const opening = openingMap.get(item.material_code) || { qty: 0, amount: 0 };
    const change = changeMap.get(item.material_code) || { qty: 0, amount: 0 };
    return {
      code: item.material_code,
      name: item.material_name,
      specification: item.specification,
      unit: item.unit,
      price: Number(item.reference_price || 0),
      enabled: item.status,
      stockQty: round2(opening.qty + change.qty),
      stockAmount: round2(opening.amount + change.amount),
      isStocked: 1,
      category: item.category_id,
      categoryName: item.category?.category_name || "",
    };
  });
}

export async function readBusinessDb() {
  const [
    materialRows,
    openingRows,
    inventoryLogRows,
    supplierRows,
    warehouseRows,
    warningConfigRows,
    monthlyRecordRows,
    workflowMap,
    businessLogRows,
    userRows,
    organizationRows,
    userRoleRows,
    purchaseBucket,
    requisitionBucket,
    stockInBucket,
    stockOutBucket,
    stockCheckBucket,
    returnBucket,
    lossBucket,
    overflowBucket,
  ] = await Promise.all([
    MaterialArchive.findAll({
      where: { delete_flag: 0 },
      include: [{ model: MaterialCategory, as: "category", attributes: ["category_name"], required: false }],
      order: [["id", "ASC"]],
    }),
    InventoryOpening.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    InventoryChangeLog.findAll({ order: [["id", "ASC"]] }),
    EnterpriseArchive.findAll({ where: { delete_flag: 0, enterprise_type: "supplier" }, order: [["id", "ASC"]] }),
    FirstWarehouseArchive.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    StockWarningConfig.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    WarehouseMonthlyRecord.findAll({ order: [["operate_time", "ASC"], ["id", "ASC"]] }),
    listWorkflowMap("business"),
    SysOperationLog.findAll({
      where: { target_type: ["purchase", "requisition", "stockIn", "stockOut", "stockCheck", "returnOrder", "lossOrder", "overflowOrder", "warehouse"] },
      order: [["id", "ASC"]],
    }),
    SysUser.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysOrg.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysUserRole.findAll({
      include: [{ model: SysRole, as: "role", attributes: ["role_name"], required: false }],
      order: [["user_id", "ASC"]],
    }),
    loadOrderBucket("purchase"),
    loadOrderBucket("requisition"),
    loadOrderBucket("stockIn"),
    loadOrderBucket("stockOut"),
    loadOrderBucket("stockCheck"),
    loadOrderBucket("returnOrder"),
    loadOrderBucket("lossOrder"),
    loadOrderBucket("overflowOrder"),
  ]);

  const materialMap = new Map(materialRows.map((item) => [item.material_code, item]));
  const orgNameById = new Map(organizationRows.map((item) => [Number(item.id), item.org_name]));
  const roleNamesByUserId = new Map();
  for (const binding of userRoleRows) {
    const userId = Number(binding.user_id);
    const roleName = binding.role?.role_name;
    if (!roleName) continue;
    if (!roleNamesByUserId.has(userId)) roleNamesByUserId.set(userId, []);
    roleNamesByUserId.get(userId).push(roleName);
  }

  return {
    materials: buildMaterialRows(materialMap, openingRows, inventoryLogRows),
    inventoryOpenings: mapInventoryOpenings(openingRows),
    suppliers: supplierRows.map((item) => ({
      code: item.enterprise_code,
      name: item.enterprise_name,
      contactInfo: item.contact_phone || "",
      enabled: item.status,
    })),
    warehouses: warehouseRows.map(mapWarehouseSummary),
    users: userRows.map((item) => ({
      id: item.id,
      username: item.username,
      realName: item.real_name,
      orgId: item.org_id,
      orgName: orgNameById.get(Number(item.org_id)) || "",
      status: item.status,
      roleNames: roleNamesByUserId.get(Number(item.id)) || [],
    })),
    organizations: organizationRows.map((item) => ({
      id: item.id,
      orgCode: item.org_code,
      orgName: item.org_name,
      parentId: item.parent_id,
    })),
    workflows: workflowMap,
    purchaseOrders: purchaseBucket.orders,
    purchaseApprovals: purchaseBucket.approvals,
    requisitions: requisitionBucket.orders,
    requisitionApprovals: requisitionBucket.approvals,
    stockIns: stockInBucket.orders,
    stockInApprovals: stockInBucket.approvals,
    stockOuts: stockOutBucket.orders,
    stockOutApprovals: stockOutBucket.approvals,
    stockChecks: stockCheckBucket.orders,
    stockCheckApprovals: stockCheckBucket.approvals,
    returnOrders: returnBucket.orders,
    returnApprovals: returnBucket.approvals,
    lossOrders: lossBucket.orders,
    lossApprovals: lossBucket.approvals,
    overflowOrders: overflowBucket.orders,
    overflowApprovals: overflowBucket.approvals,
    inventoryChangeLogs: mapInventoryLogs(inventoryLogRows),
    monthlyRecords: monthlyRecordRows.map((item) => ({
      id: item.id,
      warehouseCode: item.warehouse_code,
      month: `${item.monthly_year}-${String(item.monthly_month).padStart(2, "0")}`,
      action: item.monthly_type,
      actor: item.operate_user || "",
      status: item.monthly_status || "success",
      operateTime: toIso(item.operate_time),
      remark: item.remark || "",
      reportUrl: item.report_url || "",
    })),
    warningConfigs: warningConfigRows.map((item) => ({
      id: item.id,
      materialCode: item.material_code,
      warehouseCode: item.warehouse_code,
      minQty: Number(item.min_stock || 0),
      maxQty: Number(item.max_stock || 0),
      warningMode: item.warning_mode || "",
      notifyMode: item.notify_mode || "",
      isValid: item.is_valid,
      deleteFlag: item.delete_flag,
    })),
    warningRecords: [],
    checkReports: [],
    templates: {},
    logs: mapSysLogs(businessLogRows),
  };
}

async function replaceTimelineAndRoutes(db, transaction) {
  await AppOrderTimeline.destroy({
    where: { scope: "business" },
    transaction,
  });
  await AppOrderRouteResult.destroy({
    where: { scope: "business" },
    transaction,
  });

  const timelineRows = [];
  const routeRows = [];

  for (const moduleKey of Object.keys(ORDER_SPECS)) {
    const orderKey = ORDER_SPECS[moduleKey].orderKey;
    for (const order of db[orderKey] || []) {
      for (const event of order.timeline || []) {
        timelineRows.push({
          scope: "business",
          module_key: moduleKey,
          order_no: order.orderNo,
          action: event.action,
          label: event.label || event.action,
          remark: event.remark || "",
          actor: event.actor || "system",
          event_time: event.time ? new Date(event.time) : new Date(),
        });
      }
      for (const route of order.routeResult || []) {
        routeRows.push({
          scope: "business",
          module_key: moduleKey,
          source_order_no: order.orderNo,
          target_type: route.type,
          target_order_no: route.orderNo,
          target_status: route.status || "",
          create_time: new Date(),
        });
      }
    }
  }

  if (timelineRows.length) {
    await AppOrderTimeline.bulkCreate(timelineRows, { transaction });
  }
  if (routeRows.length) {
    await AppOrderRouteResult.bulkCreate(routeRows, { transaction });
  }
}

async function replaceInventoryLogs(logs, transaction) {
  await InventoryChangeLog.destroy({ where: {}, transaction });
  if (!logs.length) return;
  await InventoryChangeLog.bulkCreate(
    logs.map((item) => ({
      material_code: item.materialCode,
      change_type: item.changeType,
      change_quantity: item.changeQuantity,
      change_amount: item.changeAmount,
      related_order_id: item.relatedOrderId,
      related_order_type: item.relatedOrderType,
      operate_user: item.operateUser,
      operate_time: item.operateTime ? new Date(item.operateTime) : new Date(),
    })),
    { transaction }
  );
}

async function replaceBusinessLogs(logs, transaction) {
  await SysOperationLog.destroy({
    where: { target_type: ["purchase", "requisition", "stockIn", "stockOut", "stockCheck", "returnOrder", "lossOrder", "overflowOrder", "warehouse"] },
    transaction,
  });
  if (!logs.length) return;
  await SysOperationLog.bulkCreate(
    logs.map((item) => ({
      operate_user: item.actor || "system",
      operate_type: item.operateType,
      target_type: item.targetType,
      target_id: item.targetId,
      operate_content: item.operateContent,
      ip_address: "127.0.0.1",
      operate_time: item.operateTime ? new Date(item.operateTime) : new Date(),
    })),
    { transaction }
  );
}

export async function writeBusinessDb(db) {
  return sequelize.transaction(async (transaction) => {
    for (const moduleKey of Object.keys(ORDER_SPECS)) {
      const spec = ORDER_SPECS[moduleKey];
      const orders = db[spec.orderKey] || [];
      const approvals = db[spec.approvalKey] || [];
      for (const order of orders) {
        const orderApprovals = approvals.filter((item) => Number(item.orderId) === Number(order.id));
        await syncOrderSnapshotToDb(moduleKey, order, orderApprovals);
      }
    }

    await replaceTimelineAndRoutes(db, transaction);
    await replaceInventoryLogs(db.inventoryChangeLogs || [], transaction);
    await replaceBusinessLogs(db.logs || [], transaction);
  });
}

export { nextId };
