import { Op } from "sequelize";
import models, { sequelize } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { listWorkflowMap } from "./workflowService.js";

const {
  MaterialArchive,
  MaterialCategory,
  EnterpriseArchive,
  FirstWarehouseArchive,
  StockWarningConfig,
  StockWarningRecord,
  InventoryOpening,
  WarehouseCheckReport,
  WarehouseMonthlyRecord,
  ProcurementOrder,
  ProcurementOrderDetail,
  ProcurementApproval,
  DepartmentMaterialApply,
  DepartmentMaterialApplyDetail,
  DepartmentApplyApproval,
  FirstWarehouseInbound,
  FirstWarehouseInboundDetail,
  FirstWarehouseInboundApproval,
  FirstWarehouseOutbound,
  FirstWarehouseOutboundDetail,
  FirstWarehouseOutboundApproval,
  FirstWarehouseCheckMain,
  FirstWarehouseCheckDetail,
  FirstWarehouseCheckApproval,
  FirstWarehouseReturnMain,
  FirstWarehouseReturnDetail,
  FirstWarehouseReturnApproval,
  FirstWarehouseLossMain,
  FirstWarehouseLossDetail,
  FirstWarehouseLossApproval,
  FirstWarehouseOverplusMain,
  FirstWarehouseOverplusDetail,
  FirstWarehouseOverplusApproval,
  SysOperationLog,
} = models;

const orderSpecs = {
  purchase: {
    model: ProcurementOrder,
    detailModel: ProcurementOrderDetail,
    approvalModel: ProcurementApproval,
    idField: "order_id",
    whereKey: "order_no",
    codeField: "order_no",
    statusField: "order_status",
    toRow(order) {
      return {
        order_no: order.orderNo,
        purchase_mode: order.mode || order.purchaseMode || null,
        purchase_dept: order.purchaseDept || null,
        purchase_user: order.purchaseUser || null,
        supplier_code: order.supplierCode || null,
        contact_info: order.contactInfo || null,
        arrival_deadline: order.arrivalDeadline ? new Date(order.arrivalDeadline) : null,
        total_amount: Number(order.totalAmount || 0),
        order_status: order.status || "draft",
        related_apply_no: order.relatedRequisitionNo || null,
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.order_no,
        mode: row.purchase_mode || "manual",
        status: row.order_status,
        purchaseDept: row.purchase_dept,
        purchaseUser: row.purchase_user,
        supplierCode: row.supplier_code,
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        purchase_quantity: Number(line.quantity || 0),
        unit_price: Number(line.unitPrice || 0),
        amount: Number(line.amount || 0),
        remark: line.remark || null,
      };
    },
  },
  requisition: {
    model: DepartmentMaterialApply,
    detailModel: DepartmentMaterialApplyDetail,
    approvalModel: DepartmentApplyApproval,
    idField: "apply_id",
    whereKey: "apply_no",
    codeField: "apply_no",
    statusField: "apply_status",
    toRow(order) {
      return {
        apply_no: order.orderNo,
        apply_mode: order.mode || null,
        apply_type: order.requisitionType || null,
        dept_code: order.requestDept || null,
        parent_warehouse_code: order.parentWarehouse || null,
        apply_user: order.requestUser || null,
        apply_time: order.requestTime ? new Date(order.requestTime) : null,
        apply_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        related_history_no: order.relatedHistoryNo || null,
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.apply_no,
        mode: row.apply_mode || "manual",
        status: row.apply_status,
        requestDept: row.dept_code,
        requestUser: row.apply_user,
        parentWarehouse: row.parent_warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        apply_quantity: Number(line.quantity || 0),
        unit_price: Number(line.unitPrice || 0),
        amount: Number(line.amount || 0),
        remark: line.remark || null,
      };
    },
  },
  stockIn: {
    model: FirstWarehouseInbound,
    detailModel: FirstWarehouseInboundDetail,
    approvalModel: FirstWarehouseInboundApproval,
    idField: "inbound_id",
    whereKey: "inbound_no",
    codeField: "inbound_no",
    statusField: "inbound_status",
    toRow(order) {
      return {
        inbound_no: order.orderNo,
        inbound_mode: order.mode || null,
        purchase_dept: order.purchaseDept || null,
        storekeeper: order.storekeeper || null,
        purchaser: order.purchaser || null,
        supplier_code: order.supplierCode || null,
        receiver: order.receiver || null,
        delivery_no: order.deliveryNo || null,
        inbound_time: order.inboundTime ? new Date(order.inboundTime) : null,
        inbound_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        total_amount: Number(order.totalAmount || 0),
        related_purchase_no: order.relatedPurchaseNo || null,
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.inbound_no,
        mode: row.inbound_mode || "manual",
        status: row.inbound_status,
        purchaseDept: row.purchase_dept,
        storekeeper: row.storekeeper,
        purchaser: row.purchaser,
        supplierCode: row.supplier_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        inbound_quantity: Number(line.quantity || 0),
        unit_price: Number(line.unitPrice || 0),
        amount: Number(line.amount || 0),
        remark: line.remark || null,
      };
    },
  },
  stockOut: {
    model: FirstWarehouseOutbound,
    detailModel: FirstWarehouseOutboundDetail,
    approvalModel: FirstWarehouseOutboundApproval,
    idField: "outbound_id",
    whereKey: "outbound_no",
    codeField: "outbound_no",
    statusField: "outbound_status",
    toRow(order) {
      return {
        outbound_no: order.orderNo,
        outbound_mode: order.mode || null,
        outbound_type: order.outboundType || null,
        use_dept: order.useDept || null,
        use_user: order.useUser || null,
        warehouse_code: order.warehouseCode || null,
        outbound_time: order.outboundTime ? new Date(order.outboundTime) : null,
        outbound_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        total_amount: Number(order.totalAmount || 0),
        related_apply_no: order.relatedRequisitionNo || null,
        related_inbound_no: order.relatedStockInNo || null,
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.outbound_no,
        mode: row.outbound_mode || "manual",
        status: row.outbound_status,
        outboundType: row.outbound_type,
        useDept: row.use_dept,
        useUser: row.use_user,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        outbound_quantity: Number(line.quantity || 0),
        unit_price: Number(line.unitPrice || 0),
        amount: Number(line.amount || 0),
        remark: line.remark || null,
      };
    },
  },
  stockCheck: {
    model: FirstWarehouseCheckMain,
    detailModel: FirstWarehouseCheckDetail,
    approvalModel: FirstWarehouseCheckApproval,
    idField: "check_id",
    whereKey: "check_no",
    codeField: "check_no",
    statusField: "check_status",
    toRow(order) {
      return {
        check_no: order.orderNo,
        warehouse_code: order.warehouseCode || null,
        check_date: order.checkDate ? new Date(order.checkDate) : null,
        checker: order.checker || null,
        check_status: order.status || "draft",
        material_total_count: Number(order.totalQuantity || 0),
        difference_total_amount: Number(order.differenceAmount || order.totalAmount || 0),
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.check_no,
        mode: "manual",
        status: row.check_status,
        warehouseCode: row.warehouse_code,
        checker: row.checker,
        totalQuantity: Number(row.material_total_count || 0),
        totalAmount: Number(row.difference_total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        book_quantity: Number(line.bookQuantity || 0),
        book_price: Number(line.bookPrice || 0),
        book_amount: Number(line.bookAmount || 0),
        actual_quantity: line.actualQuantity == null ? null : Number(line.actualQuantity),
        actual_price: line.actualPrice == null ? null : Number(line.actualPrice),
        actual_amount: line.actualAmount == null ? null : Number(line.actualAmount),
        diff_quantity: line.diffQuantity == null ? null : Number(line.diffQuantity),
        diff_amount: line.diffAmount == null ? null : Number(line.diffAmount),
        check_result: line.result || null,
        remark: line.remark || null,
      };
    },
  },
  returnOrder: {
    model: FirstWarehouseReturnMain,
    detailModel: FirstWarehouseReturnDetail,
    approvalModel: FirstWarehouseReturnApproval,
    idField: "return_id",
    whereKey: "return_no",
    codeField: "return_no",
    statusField: "return_status",
    toRow(order) {
      return {
        return_no: order.orderNo,
        supplier_code: order.supplierCode || null,
        dept_code: order.purchaseDept || null,
        warehouse_code: order.warehouseCode || null,
        return_person: order.returnPerson || null,
        return_date: order.returnDate ? new Date(order.returnDate) : null,
        return_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        total_amount: Number(order.totalAmount || 0),
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.return_no,
        mode: "manual",
        status: row.return_status,
        purchaseDept: row.dept_code,
        returnPerson: row.return_person,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        return_quantity: Number(line.quantity || 0),
        return_price: Number(line.unitPrice || 0),
        return_amount: Number(line.amount || 0),
        stock_quantity: Number(line.stockQuantity || 0),
        remark: line.remark || null,
      };
    },
  },
  lossOrder: {
    model: FirstWarehouseLossMain,
    detailModel: FirstWarehouseLossDetail,
    approvalModel: FirstWarehouseLossApproval,
    idField: "loss_id",
    whereKey: "loss_no",
    codeField: "loss_no",
    statusField: "loss_status",
    toRow(order) {
      return {
        loss_no: order.orderNo,
        warehouse_code: order.warehouseCode || null,
        loss_date: order.lossDate ? new Date(order.lossDate) : null,
        loss_person: order.lossPerson || null,
        loss_reason: order.lossReason || null,
        loss_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        total_amount: Number(order.totalAmount || 0),
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.loss_no,
        mode: "manual",
        status: row.loss_status,
        lossPerson: row.loss_person,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        loss_quantity: Number(line.quantity || 0),
        loss_price: Number(line.unitPrice || 0),
        loss_amount: Number(line.amount || 0),
        stock_quantity: Number(line.stockQuantity || 0),
        remark: line.remark || null,
      };
    },
  },
  overflowOrder: {
    model: FirstWarehouseOverplusMain,
    detailModel: FirstWarehouseOverplusDetail,
    approvalModel: FirstWarehouseOverplusApproval,
    idField: "overflow_id",
    whereKey: "overflow_no",
    codeField: "overflow_no",
    statusField: "overflow_status",
    toRow(order) {
      return {
        overflow_no: order.orderNo,
        warehouse_code: order.warehouseCode || null,
        overflow_date: order.overflowDate ? new Date(order.overflowDate) : null,
        overflow_person: order.overflowPerson || null,
        overflow_reason: order.overflowReason || null,
        overflow_status: order.status || "draft",
        total_quantity: Number(order.totalQuantity || 0),
        total_amount: Number(order.totalAmount || 0),
        remark: order.remark || null,
      };
    },
    fromRow(row) {
      return {
        id: row.id,
        orderNo: row.overflow_no,
        mode: "manual",
        status: row.overflow_status,
        overflowPerson: row.overflow_person,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapDetail(line) {
      return {
        material_code: line.materialCode,
        material_name: line.materialName,
        specification: line.specification,
        unit: line.unit,
        overflow_quantity: Number(line.quantity || 0),
        overflow_price: Number(line.unitPrice || 0),
        overflow_amount: Number(line.amount || 0),
        stock_quantity: Number(line.stockQuantity || 0),
        remark: line.remark || null,
      };
    },
  },
};

function normalizeApprovalRows(approvals = [], createTime) {
  const fallbackCreateTime = createTime ? new Date(createTime) : now();
  return approvals.flatMap((approval) => {
    const nodeOrder = Number(approval.approvalNode || approval.node || 0);
    const approverStatuses =
      Array.isArray(approval.approverStatuses) && approval.approverStatuses.length
        ? approval.approverStatuses
        : (Array.isArray(approval.approvers) && approval.approvers.length
            ? approval.approvers
            : [approval.actor || "system"]).map((approver) => ({
              approver,
              approvalResult: approval.approvalResult || "",
              rejectReason: approval.rejectReason || "",
              approvalTime: approval.approvalTime || "",
            }));

    const approvalTimeLimit = Number(approval.approvalTimeLimit);

    return approverStatuses.map((item) => ({
      approval_node: String(Number.isFinite(nodeOrder) && nodeOrder > 0 ? nodeOrder : approval.nodeName || approval.approvalNode || ""),
      node_order: Number.isFinite(nodeOrder) && nodeOrder > 0 ? nodeOrder : null,
      node_name: String(approval.nodeName || approval.name || approval.approvalNode || ""),
      approver: String(item.approver || "system"),
      approval_mode: approval.approvalMode || approval.mode || "serial",
      approval_time_limit:
        approval.approvalTimeLimit == null || approval.approvalTimeLimit === "" || !Number.isFinite(approvalTimeLimit)
          ? null
          : approvalTimeLimit,
      approval_result: item.approvalResult || "pending",
      reject_reason: item.rejectReason || null,
      approval_time: item.approvalTime ? new Date(item.approvalTime) : null,
      create_time: fallbackCreateTime,
    }));
  });
}

async function replaceOrderRelations(spec, rowId, order, approvals, transaction) {
  if (spec.detailModel) {
    await spec.detailModel.destroy({
      where: { [spec.idField]: rowId },
      transaction,
    });

    const lines = Array.isArray(order?.lines) ? order.lines : [];
    if (lines.length) {
      await spec.detailModel.bulkCreate(
        lines.map((line) => ({
          [spec.idField]: rowId,
          ...spec.mapDetail(line),
        })),
        { transaction }
      );
    }
  }

  if (spec.approvalModel) {
    await spec.approvalModel.destroy({
      where: { [spec.idField]: rowId },
      transaction,
    });

    const rows = normalizeApprovalRows(approvals, order?.createTime);
    if (rows.length) {
      await spec.approvalModel.bulkCreate(
        rows.map((item) => ({
          [spec.idField]: rowId,
          ...item,
        })),
        { transaction }
      );
    }
  }
}

function now() {
  return new Date();
}

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

function normalizeText(value, max, fieldName, required = false) {
  const text = String(value ?? "").trim();
  if (required && !text) throw new HttpError(400, `${fieldName} is required`);
  if (text.length > max) throw new HttpError(400, `${fieldName} must be at most ${max} characters`);
  return text;
}

async function getWorkflowSnapshot() {
  return listWorkflowMap("business");
}

async function getMaterialByCode(code) {
  return MaterialArchive.findOne({
    where: { material_code: code, delete_flag: 0 },
  });
}

async function getWarehouseByCode(code) {
  const row = await FirstWarehouseArchive.findOne({
    where: { warehouse_code: code, delete_flag: 0 },
  });
  return ensureWarehouseSealState(row);
}

async function ensureWarehouseSealState(row) {
  if (
    row &&
    row.warehouse_status === "sealed" &&
    row.seal_end_time &&
    new Date(row.seal_end_time).getTime() <= now().getTime()
  ) {
    await row.update({
      warehouse_status: "normal",
      seal_end_time: null,
      update_time: now(),
    });
    await appendBusinessLog("autoUnseal", "warehouse", row.id, `${row.warehouse_code}:auto-unseal`, "system");
  }
  return row;
}

function mapWarningConfig(row) {
  return {
    id: row.id,
    materialCode: row.material_code,
    warehouseCode: row.warehouse_code,
    minQty: Number(row.min_stock || 0),
    maxQty: Number(row.max_stock || 0),
    warningMode: row.warning_mode || "",
    notifyMode: row.notify_mode || "",
    status: row.is_valid ? "active" : "inactive",
    deleteFlag: row.delete_flag,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
  };
}

function mapWarningRecord(row) {
  return {
    id: row.id,
    configId: row.config_id,
    materialCode: row.material_code,
    warehouseCode: row.warehouse_code,
    warningType: row.warning_type,
    currentQty: Number(row.current_stock_qty || 0),
    status: row.warning_status || "open",
    actor: row.handle_user || "",
    warningTime: toIso(row.warning_time),
    handleTime: toIso(row.handle_time),
    remark: row.handle_remark || "",
  };
}

function mapCheckReport(row) {
  let content = {};
  try {
    content = row.report_content ? JSON.parse(row.report_content) : {};
  } catch {
    content = {};
  }
  return {
    id: row.id,
    checkTime: toIso(row.create_time),
    scope: row.check_scope || "all",
    warehouseCode: row.warehouse_code || "",
    month: content.month || "",
    result: row.check_result || "normal",
    issues: content.issues || [],
    suggestion: row.suggestion || "",
    deleteFlag: 0,
  };
}

function mapMonthlyRecord(row) {
  return {
    id: row.id,
    warehouseCode: row.warehouse_code,
    month: `${row.monthly_year}-${String(row.monthly_month).padStart(2, "0")}`,
    action: row.monthly_type,
    actor: row.operate_user || "",
    status: row.monthly_status || "success",
    operateTime: toIso(row.operate_time),
    remark: row.remark || "",
    reportUrl: row.report_url || "",
    deleteFlag: 0,
  };
}

async function appendBusinessLog(operateType, targetType, targetId, operateContent, actor = "system") {
  await SysOperationLog.create({
    operate_user: actor,
    operate_type: operateType,
    target_type: targetType,
    target_id: targetId,
    operate_content: operateContent,
    ip_address: "127.0.0.1",
    operate_time: now(),
  });
}

async function getCurrentStockQty(materialCode, warehouseCode) {
  const rows = await InventoryOpening.findAll({
    where: {
      material_code: materialCode,
      warehouse_code: warehouseCode,
      delete_flag: 0,
    },
  });

  return round2(rows.reduce((sum, row) => sum + Number(row.opening_qty || 0), 0));
}

async function buildPendingIssues(month = "") {
  const checks = [
    ["purchase", ProcurementOrder, "order_status", "order_no"],
    ["requisition", DepartmentMaterialApply, "apply_status", "apply_no"],
    ["stockIn", FirstWarehouseInbound, "inbound_status", "inbound_no"],
    ["stockOut", FirstWarehouseOutbound, "outbound_status", "outbound_no"],
    ["stockCheck", FirstWarehouseCheckMain, "check_status", "check_no"],
    ["returnOrder", FirstWarehouseReturnMain, "return_status", "return_no"],
    ["lossOrder", FirstWarehouseLossMain, "loss_status", "loss_no"],
    ["overflowOrder", FirstWarehouseOverplusMain, "overflow_status", "overflow_no"],
  ];

  const issues = [];
  for (const [moduleKey, model, statusField, codeField] of checks) {
    const rows = await model.findAll({ where: { delete_flag: 0 } });
    for (const row of rows) {
      const status = String(row[statusField] || "").toLowerCase();
      const createTime = toIso(row.create_time);
      if (month && !createTime.startsWith(month)) continue;
      if (!status || ["approved", "已审核", "completed", "success"].includes(status)) continue;
      issues.push({
        moduleKey,
        orderNo: row[codeField],
        status: row[statusField],
        reason: "Uncompleted business exists",
      });
    }
  }
  return issues;
}

export async function getBusinessOverviewDirect() {
  const [
    materials,
    suppliers,
    warehouses,
    purchaseCount,
    requisitionCount,
    stockInCount,
    stockOutCount,
    stockCheckCount,
    returnCount,
    lossCount,
    overflowCount,
    warningCount,
    workflows,
  ] = await Promise.all([
    MaterialArchive.findAll({
      where: { delete_flag: 0 },
      include: [{ model: MaterialCategory, as: "category", attributes: ["id", "category_name"], required: false }],
      order: [["id", "DESC"]],
    }),
    EnterpriseArchive.findAll({ where: { delete_flag: 0, enterprise_type: "supplier" }, order: [["id", "DESC"]] }),
    FirstWarehouseArchive.findAll({ where: { delete_flag: 0 }, order: [["id", "DESC"]] }),
    ProcurementOrder.count({ where: { delete_flag: 0 } }),
    DepartmentMaterialApply.count({ where: { delete_flag: 0 } }),
    FirstWarehouseInbound.count({ where: { delete_flag: 0 } }),
    FirstWarehouseOutbound.count({ where: { delete_flag: 0 } }),
    FirstWarehouseCheckMain.count({ where: { delete_flag: 0 } }),
    FirstWarehouseReturnMain.count({ where: { delete_flag: 0 } }),
    FirstWarehouseLossMain.count({ where: { delete_flag: 0 } }),
    FirstWarehouseOverplusMain.count({ where: { delete_flag: 0 } }),
    StockWarningRecord.count({
      where: {
        warning_status: { [Op.ne]: "handled" },
      },
    }),
    getWorkflowSnapshot(),
  ]);

  return {
    materials: materials.map((item) => ({
      code: item.material_code,
      name: item.material_name,
      specification: item.specification,
      unit: item.unit,
      price: Number(item.reference_price || 0),
      enabled: item.status,
      stockQty: 0,
      stockAmount: 0,
      isStocked: 1,
      category: item.category_id,
      categoryName: item.category?.category_name || "",
    })),
    suppliers: suppliers.map((item) => ({
      code: item.enterprise_code,
      name: item.enterprise_name,
      contactInfo: item.contact_phone || "",
      enabled: item.status,
    })),
    warehouses: (await Promise.all(warehouses.map((item) => ensureWarehouseSealState(item)))).map((item) => ({
      code: item.warehouse_code,
      name: item.warehouse_name,
      manager: item.manager_user_id,
      status: item.warehouse_status || "normal",
      monthlyState: item.warehouse_status || "unclosed",
      lastMonthlyTime: toIso(item.last_monthly_time),
      sealUntil: toIso(item.seal_end_time),
      enabled: item.status,
    })),
    workflows,
    stats: {
      purchaseCount,
      requisitionCount,
      stockInCount,
      stockOutCount,
      stockCheckCount,
      returnCount,
      lossCount,
      overflowCount,
      warningCount,
    },
  };
}

export async function listWarningConfigsDirect() {
  const rows = await StockWarningConfig.findAll({
    where: { delete_flag: 0 },
    order: [["id", "DESC"]],
  });
  return rows.map(mapWarningConfig);
}

export async function saveWarningConfigDirect(payload) {
  const materialCode = normalizeText(payload.materialCode, 20, "Material code", true);
  const warehouseCode = normalizeText(payload.warehouseCode, 20, "Warehouse code", true);
  const minQty = Number(payload.minQty);
  const maxQty = Number(payload.maxQty);
  if (minQty < 0 || maxQty < 0) throw new HttpError(400, "Warning quantity cannot be negative");
  if (minQty >= maxQty) throw new HttpError(400, "Minimum stock cannot be greater than or equal to maximum stock");

  const [material, warehouse] = await Promise.all([
    getMaterialByCode(materialCode),
    getWarehouseByCode(warehouseCode),
  ]);
  if (!material || Number(material.status) !== 1) throw new HttpError(400, "Material is invalid or disabled");
  if (!warehouse || Number(warehouse.status) !== 1) throw new HttpError(400, "Warehouse is invalid or disabled");

  let row = await StockWarningConfig.findOne({
    where: { material_code: materialCode, warehouse_code: warehouseCode, delete_flag: 0 },
  });

  if (!row) {
    row = await StockWarningConfig.create({
      material_code: materialCode,
      warehouse_code: warehouseCode,
      min_stock: round2(minQty),
      max_stock: round2(maxQty),
      warning_mode: payload.warningMode || "system",
      notify_mode: payload.notifyMode || "system",
      is_valid: 1,
      create_time: now(),
      update_time: now(),
      delete_flag: 0,
    });
  } else {
    await row.update({
      min_stock: round2(minQty),
      max_stock: round2(maxQty),
      warning_mode: payload.warningMode || row.warning_mode,
      notify_mode: payload.notifyMode || row.notify_mode,
      is_valid: 1,
      update_time: now(),
    });
  }

  await appendBusinessLog("warningConfig", "warehouse", row.id, `${materialCode}:${warehouseCode}`, payload.actor || "system");
  return mapWarningConfig(row);
}

export async function deleteWarningConfigDirect(id) {
  const row = await StockWarningConfig.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Warning config not found");
  await row.update({ delete_flag: 1, is_valid: 0, update_time: now() });
  await appendBusinessLog("deleteWarningConfig", "warehouse", row.id, `${row.material_code}:${row.warehouse_code}`, "system");
  return mapWarningConfig(row);
}

export async function runWarningScanDirect() {
  const configs = await StockWarningConfig.findAll({
    where: { delete_flag: 0, is_valid: 1 },
    order: [["id", "DESC"]],
  });

  const records = [];
  for (const config of configs) {
    const currentQty = await getCurrentStockQty(config.material_code, config.warehouse_code);
    let warningType = "";
    if (currentQty <= Number(config.min_stock || 0)) warningType = "low";
    if (currentQty >= Number(config.max_stock || 0)) warningType = "high";
    if (!warningType) continue;

    let row = await StockWarningRecord.findOne({
      where: {
        config_id: config.id,
        warning_status: { [Op.ne]: "handled" },
      },
      order: [["id", "DESC"]],
    });

    if (!row) {
      row = await StockWarningRecord.create({
        config_id: config.id,
        material_code: config.material_code,
        warehouse_code: config.warehouse_code,
        warning_type: warningType,
        current_stock_qty: currentQty,
        warning_time: now(),
        warning_status: "open",
      });
    } else {
      await row.update({
        warning_type: warningType,
        current_stock_qty: currentQty,
        warning_time: now(),
      });
    }

    records.push(mapWarningRecord(row));
  }

  return records;
}

export async function listWarningRecordsDirect(query = {}) {
  const where = {};
  if (query.status) where.warning_status = query.status;
  const rows = await StockWarningRecord.findAll({
    where,
    order: [["warning_time", "DESC"]],
  });
  const data = rows.map(mapWarningRecord);
  const keyword = String(query.keyword || "").trim().toLowerCase();
  if (!keyword) return data;
  return data.filter((item) =>
    JSON.stringify(item).toLowerCase().includes(keyword)
  );
}

export async function handleWarningRecordDirect(id, payload = {}) {
  const row = await StockWarningRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "Warning record not found");
  if (row.warning_status === "handled") throw new HttpError(400, "Warning record is already handled");
  await row.update({
    warning_status: "handled",
    handle_user: payload.actor || "system",
    handle_time: now(),
    handle_remark: normalizeText(payload.remark, 100, "Handle remark"),
  });
  return mapWarningRecord(row);
}

export async function deleteWarningRecordDirect(id) {
  const row = await StockWarningRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "Warning record not found");
  await row.destroy();
  await appendBusinessLog(
    "deleteWarningRecord",
    "warehouse",
    row.id,
    `${row.material_code}:${row.warehouse_code}`,
    "system"
  );
  return { id: row.id };
}

export async function runOneClickCheckDirect(payload = {}) {
  const month = String(payload.month || "").trim();
  const issues = await buildPendingIssues(month);
  const row = await WarehouseCheckReport.create({
    check_scope: payload.scope || "all",
    warehouse_code: String(payload.warehouseCode || "").trim() || null,
    check_type: "one-click-check",
    check_result: issues.length ? "abnormal" : "normal",
    abnormal_count: issues.length,
    report_content: JSON.stringify({ month, issues }),
    suggestion: issues.length
      ? "Please complete or resolve pending business before monthly close."
      : "No pending issues.",
    create_user: payload.actor || "system",
    create_time: now(),
  });

  return mapCheckReport(row);
}

export async function listCheckReportsDirect() {
  const rows = await WarehouseCheckReport.findAll({
    order: [["create_time", "DESC"]],
  });
  return rows.map(mapCheckReport);
}

export async function runMonthlyActionDirect(payload = {}, currentUser = null) {
  const warehouseCode = normalizeText(payload.warehouseCode, 20, "Warehouse code", true);
  const action = normalizeText(payload.action, 20, "Monthly action", true);
  const actor = payload.actor || "system";
  const month = normalizeText(payload.month, 7, "Month");
  const isSuperAdmin = Boolean(
    currentUser?.roles?.some((role) => Number(role.id) === 1)
  );

  const warehouse = await getWarehouseByCode(warehouseCode);
  if (!warehouse) throw new HttpError(400, "Warehouse is invalid or disabled");

  const openIssues = await buildPendingIssues(month);
  if (["preClose", "close"].includes(action) && openIssues.length) {
    throw new HttpError(400, `There are unfinished business records, ${action} is not allowed`);
  }
  if (action === "reverse" && !isSuperAdmin) {
    throw new HttpError(403, "Only super admin can reverse monthly close");
  }

  if (action === "preClose") {
    await warehouse.update({ warehouse_status: "preClosed", update_time: now() });
  } else if (action === "close") {
    await warehouse.update({
      warehouse_status: "closed",
      last_monthly_time: now(),
      update_time: now(),
    });
  } else if (action === "reverse") {
    await warehouse.update({ warehouse_status: "normal", update_time: now() });
  } else if (action === "seal") {
    await warehouse.update({
      warehouse_status: "sealed",
      seal_end_time: payload.sealUntil ? new Date(payload.sealUntil) : null,
      update_time: now(),
    });
  } else if (action === "unseal") {
    await warehouse.update({
      warehouse_status: "normal",
      seal_end_time: null,
      update_time: now(),
    });
  } else {
    throw new HttpError(400, "Unsupported monthly action");
  }

  const [year, monthNo] = (month || new Date().toISOString().slice(0, 7)).split("-");
  const row = await WarehouseMonthlyRecord.create({
    warehouse_code: warehouseCode,
    monthly_year: Number(year),
    monthly_month: Number(monthNo),
    monthly_type: action,
    operate_user: actor,
    monthly_status: "success",
    report_url: `${action}_${warehouseCode}_${Date.now()}.json`,
    remark: normalizeText(payload.remark, 100, "Monthly remark"),
    operate_time: now(),
  });

  await appendBusinessLog("monthlyAction", "warehouse", row.id, `${warehouseCode}:${action}`, actor);
  return mapMonthlyRecord(row);
}

export async function listMonthlyRecordsDirect() {
  const rows = await WarehouseMonthlyRecord.findAll({
    order: [["operate_time", "DESC"]],
  });
  return rows.map(mapMonthlyRecord);
}

export async function getBusinessLogsDirect() {
  const rows = await SysOperationLog.findAll({
    order: [["operate_time", "DESC"]],
    limit: 200,
  });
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

export function hasDirectOrderModule(moduleKey) {
  return Boolean(orderSpecs[moduleKey]);
}

export async function syncOrderSnapshotToDb(moduleKey, order, approvals = []) {
  const spec = orderSpecs[moduleKey];
  if (!spec || !order?.orderNo) return null;

  const payload = spec.toRow(order);
  return sequelize.transaction(async (transaction) => {
    const existing = await spec.model.findOne({
      where: { [spec.whereKey]: order.orderNo },
      transaction,
    });

    if (!existing) {
      const row = await spec.model.create(
        {
          ...payload,
          create_time: order.createTime ? new Date(order.createTime) : now(),
          update_time: order.updateTime ? new Date(order.updateTime) : now(),
          delete_flag: order.deleteFlag === 1 ? 1 : 0,
        },
        { transaction }
      );
      await replaceOrderRelations(spec, row.id, order, approvals, transaction);
      return spec.fromRow(row);
    }

    await existing.update(
      {
        ...payload,
        update_time: order.updateTime ? new Date(order.updateTime) : now(),
        delete_flag: order.deleteFlag === 1 ? 1 : 0,
      },
      { transaction }
    );
    await replaceOrderRelations(spec, existing.id, order, approvals, transaction);
    return spec.fromRow(existing);
  });
}

export async function listDirectOrderSnapshots(moduleKey, query = {}) {
  const spec = orderSpecs[moduleKey];
  if (!spec) return null;

  const keyword = String(query.keyword || "").trim();
  const status = String(query.status || "").trim();
  const rows = await spec.model.findAll({
    where: {
      delete_flag: 0,
      ...(status ? { [spec.statusField]: status } : {}),
      ...(keyword
        ? {
            [Op.or]: [
              { [spec.codeField]: { [Op.like]: `%${keyword}%` } },
              { remark: { [Op.like]: `%${keyword}%` } },
            ],
          }
        : {}),
    },
    order: [["id", "DESC"]],
  });

  return rows.map((row) => spec.fromRow(row));
}
