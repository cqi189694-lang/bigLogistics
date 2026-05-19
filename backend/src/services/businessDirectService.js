import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Op, col, fn, where as sequelizeWhere } from "sequelize";
import models, { sequelize } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { listWorkflowMap } from "./workflowService.js";

const {
  MaterialArchive,
  MaterialCategory,
  BaseDictionary,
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
  FirstWarehouseReturnInboundRel,
  FirstWarehouseLossMain,
  FirstWarehouseLossDetail,
  FirstWarehouseLossApproval,
  FirstWarehouseOverplusMain,
  FirstWarehouseOverplusDetail,
  FirstWarehouseOverplusApproval,
  SysOperationLog,
  SystemNotification,
  SysOrg,
  SysRole,
  SysUser,
  SysUserRole,
} = models;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const monthlyReportDir = path.resolve(__dirname, "../../data/generated-reports/warehouse-monthly");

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
        warehouse_code: order.warehouseCode || null,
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
        check_no: order.checkNo || order.orderNo,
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
        checkNo: row.check_no,
        mode: "manual",
        status: row.check_status,
        warehouseCode: row.warehouse_code,
        checkDate: toIso(row.check_date).slice(0, 10),
        checker: row.checker,
        totalQuantity: Number(row.material_total_count || 0),
        totalAmount: Number(row.difference_total_amount || 0),
        differenceAmount: Number(row.difference_total_amount || 0),
        remark: row.remark || "",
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
    relationModel: FirstWarehouseReturnInboundRel,
    idField: "return_id",
    whereKey: "return_no",
    codeField: "return_no",
    statusField: "return_status",
    toRow(order) {
      return {
        return_no: order.returnNo || order.orderNo,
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
        returnNo: row.return_no,
        mode: "manual",
        status: row.return_status,
        supplierCode: row.supplier_code,
        purchaseDept: row.dept_code,
        returnPerson: row.return_person,
        returnDate: toIso(row.return_date).slice(0, 10),
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        remark: row.remark || "",
        createTime: toIso(row.create_time),
        updateTime: toIso(row.update_time),
      };
    },
    mapRelations(order) {
      if (!order.relatedStockInNo) return [];
      const lines = Array.isArray(order.lines) ? order.lines : [];
      return (lines.length ? lines : [{ materialCode: "" }])
        .filter((line) => line.materialCode)
        .map((line) => ({
          inbound_no: order.relatedStockInNo,
          material_code: line.materialCode,
          inbound_quantity: Number(line.inboundQuantity || line.quantity || 0),
          returned_quantity: Number(line.quantity || 0),
        }));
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
        loss_no: order.lossNo || order.orderNo,
        warehouse_code: order.warehouseCode || null,
        loss_date: order.lossDate ? new Date(order.lossDate) : null,
        loss_person: order.lossPerson || null,
        loss_reason: order.reason || order.lossReason || null,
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
        lossNo: row.loss_no,
        lossDate: toIso(row.loss_date).slice(0, 10),
        lossPerson: row.loss_person,
        lossReason: row.loss_reason,
        reason: row.loss_reason,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        remark: row.remark || "",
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
        overflow_no: order.overflowNo || order.orderNo,
        warehouse_code: order.warehouseCode || null,
        overflow_date: order.overflowDate ? new Date(order.overflowDate) : null,
        overflow_person: order.overflowPerson || null,
        overflow_reason: order.reason || order.overflowReason || null,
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
        overflowNo: row.overflow_no,
        overflowDate: toIso(row.overflow_date).slice(0, 10),
        overflowPerson: row.overflow_person,
        overflowReason: row.overflow_reason,
        reason: row.overflow_reason,
        warehouseCode: row.warehouse_code,
        totalQuantity: Number(row.total_quantity || 0),
        totalAmount: Number(row.total_amount || 0),
        remark: row.remark || "",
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

const COMPLETED_STATUSES = new Set(["approved", "completed", "success", "closed", "已审核", "已完成", "已关闭"]);
const MONTHLY_ACTIONS = new Set(["preClose", "cancelPreClose", "close", "reverse"]);
const DATA_QUALITY_CHECKS = [
  ["purchase", ProcurementOrder, ProcurementOrderDetail, "order_id", "order_status", "order_no", "create_time", ""],
  ["requisition", DepartmentMaterialApply, DepartmentMaterialApplyDetail, "apply_id", "apply_status", "apply_no", "apply_time", "parent_warehouse_code"],
  ["stockIn", FirstWarehouseInbound, FirstWarehouseInboundDetail, "inbound_id", "inbound_status", "inbound_no", "inbound_time", "warehouse_code"],
  ["stockOut", FirstWarehouseOutbound, FirstWarehouseOutboundDetail, "outbound_id", "outbound_status", "outbound_no", "outbound_time", "warehouse_code"],
  ["stockCheck", FirstWarehouseCheckMain, FirstWarehouseCheckDetail, "check_id", "check_status", "check_no", "check_date", "warehouse_code"],
  ["returnOrder", FirstWarehouseReturnMain, FirstWarehouseReturnDetail, "return_id", "return_status", "return_no", "return_date", "warehouse_code"],
  ["lossOrder", FirstWarehouseLossMain, FirstWarehouseLossDetail, "loss_id", "loss_status", "loss_no", "loss_date", "warehouse_code"],
  ["overflowOrder", FirstWarehouseOverplusMain, FirstWarehouseOverplusDetail, "overflow_id", "overflow_status", "overflow_no", "overflow_date", "warehouse_code"],
];

const MONTHLY_BUSINESS_REPORT_SPECS = [
  {
    moduleKey: "stockIn",
    label: "入库",
    model: FirstWarehouseInbound,
    detailModel: FirstWarehouseInboundDetail,
    idField: "inbound_id",
    statusField: "inbound_status",
    dateField: "inbound_time",
    quantityField: "inbound_quantity",
    amountField: "amount",
  },
  {
    moduleKey: "stockOut",
    label: "出库",
    model: FirstWarehouseOutbound,
    detailModel: FirstWarehouseOutboundDetail,
    idField: "outbound_id",
    statusField: "outbound_status",
    dateField: "outbound_time",
    quantityField: "outbound_quantity",
    amountField: "amount",
  },
  {
    moduleKey: "returnOrder",
    label: "退货",
    model: FirstWarehouseReturnMain,
    detailModel: FirstWarehouseReturnDetail,
    idField: "return_id",
    statusField: "return_status",
    dateField: "return_date",
    quantityField: "return_quantity",
    amountField: "return_amount",
  },
  {
    moduleKey: "lossOrder",
    label: "报损",
    model: FirstWarehouseLossMain,
    detailModel: FirstWarehouseLossDetail,
    idField: "loss_id",
    statusField: "loss_status",
    dateField: "loss_date",
    quantityField: "loss_quantity",
    amountField: "loss_amount",
  },
  {
    moduleKey: "overflowOrder",
    label: "报溢",
    model: FirstWarehouseOverplusMain,
    detailModel: FirstWarehouseOverplusDetail,
    idField: "overflow_id",
    statusField: "overflow_status",
    dateField: "overflow_date",
    quantityField: "overflow_quantity",
    amountField: "overflow_amount",
  },
];

const MONTHLY_INVENTORY_MOVEMENT_SPECS = [
  { model: FirstWarehouseInbound, detailModel: FirstWarehouseInboundDetail, idField: "inbound_id", statusField: "inbound_status", dateField: "inbound_time", quantityField: "inbound_quantity", sign: 1 },
  { model: FirstWarehouseOutbound, detailModel: FirstWarehouseOutboundDetail, idField: "outbound_id", statusField: "outbound_status", dateField: "outbound_time", quantityField: "outbound_quantity", sign: -1 },
  { model: FirstWarehouseReturnMain, detailModel: FirstWarehouseReturnDetail, idField: "return_id", statusField: "return_status", dateField: "return_date", quantityField: "return_quantity", sign: -1 },
  { model: FirstWarehouseLossMain, detailModel: FirstWarehouseLossDetail, idField: "loss_id", statusField: "loss_status", dateField: "loss_date", quantityField: "loss_quantity", sign: -1 },
  { model: FirstWarehouseOverplusMain, detailModel: FirstWarehouseOverplusDetail, idField: "overflow_id", statusField: "overflow_status", dateField: "overflow_date", quantityField: "overflow_quantity", sign: 1 },
  { model: FirstWarehouseCheckMain, detailModel: FirstWarehouseCheckDetail, idField: "check_id", statusField: "check_status", dateField: "check_date", quantityField: "diff_quantity", sign: 1 },
];

const MODULE_REPORT_LABELS = {
  purchase: "采购",
  requisition: "请领",
  stockIn: "入库",
  stockOut: "出库",
  stockCheck: "盘点",
  returnOrder: "退货",
  lossOrder: "报损",
  overflowOrder: "报溢",
  warningConfig: "库存预警配置",
};

const MONTHLY_ACTION_LABELS = {
  preClose: "预月结",
  cancelPreClose: "取消预月结",
  close: "正式月结",
  reverse: "反月结",
  seal: "暂封",
  unseal: "解除暂封",
};

function normalizeApprovalRows(approvals = [], createTime) {
  return approvals.flatMap((approval) => {
    const fallbackCreateTime = approval.createTime
      ? new Date(approval.createTime)
      : createTime
        ? new Date(createTime)
        : now();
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
      timeout_reminded: Number(item.timeoutReminded ?? approval.timeoutReminded ?? 0),
      timeout_remind_time: item.timeoutRemindTime || approval.timeoutRemindTime
        ? new Date(item.timeoutRemindTime || approval.timeoutRemindTime)
        : null,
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

  if (spec.relationModel && spec.mapRelations) {
    await spec.relationModel.destroy({
      where: { [spec.idField]: rowId },
      transaction,
    });

    const rows = spec.mapRelations(order);
    if (rows.length) {
      await spec.relationModel.bulkCreate(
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

const FIELD_LABELS = {
  "Material code": "物资编码",
  "Warehouse code": "库房编码",
  "Monthly action": "月结操作",
  "Monthly remark": "月结说明",
  Month: "月份",
  "Handle remark": "处理备注",
};

function fieldLabel(fieldName) {
  return FIELD_LABELS[fieldName] || fieldName || "字段";
}

function normalizeText(value, max, fieldName, required = false) {
  const text = String(value ?? "").trim();
  const label = fieldLabel(fieldName);
  if (required && !text) throw new HttpError(400, `${label}不能为空`);
  if (text.length > max) throw new HttpError(400, `${label}最多 ${max} 个字符`);
  return text;
}

function materialCodeWhere(value) {
  const rawCode = String(value ?? "");
  const trimmedCode = rawCode.trim();
  return {
    [Op.or]: [
      { material_code: rawCode },
      sequelizeWhere(fn("TRIM", col("material_code")), trimmedCode),
    ],
  };
}

async function getWorkflowSnapshot() {
  return listWorkflowMap("business");
}

async function getMaterialByCode(code) {
  return MaterialArchive.findOne({
    where: { [Op.and]: [materialCodeWhere(code)], delete_flag: 0 },
  });
}

async function getMaterialMap(codes) {
  const normalized = Array.from(new Set((codes || []).filter(Boolean).map((item) => String(item))));
  if (!normalized.length) return new Map();
  const trimmed = Array.from(new Set(normalized.map((item) => item.trim()).filter(Boolean)));
  const rows = await MaterialArchive.findAll({
    where: {
      [Op.or]: [
        { material_code: { [Op.in]: normalized } },
        sequelizeWhere(fn("TRIM", col("material_code")), { [Op.in]: trimmed }),
      ],
      delete_flag: 0,
    },
  });
  const result = new Map();
  rows.forEach((row) => {
    result.set(row.material_code, row);
    result.set(String(row.material_code || "").trim(), row);
  });
  return result;
}

function materialNameOf(row) {
  return row?.material_name || "";
}

async function getWarehouseByCode(code) {
  const row = await FirstWarehouseArchive.findOne({
    where: { warehouse_code: code, delete_flag: 0 },
  });
  return ensureWarehouseSealState(row);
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

function monthToken(value) {
  const text = String(value || "").trim();
  return /^\d{4}-\d{2}/.test(text) ? text.slice(0, 7) : new Date().toISOString().slice(0, 7);
}

function toDateOnly(value) {
  return toIso(value).slice(0, 10);
}

function rowMatchesMonth(row, month, dateField = "create_time") {
  if (!month) return true;
  return toIso(row[dateField] || row.create_time).startsWith(month);
}

function rowMatchesWarehouse(row, warehouseCode, warehouseField = "") {
  if (!warehouseCode) return true;
  if (!warehouseField) return false;
  return String(row[warehouseField] || "") === warehouseCode;
}

function isCompletedStatus(status) {
  const text = String(status || "").trim();
  return COMPLETED_STATUSES.has(text.toLowerCase()) || COMPLETED_STATUSES.has(text);
}

function monthEndExclusive(month = "") {
  const token = monthToken(month);
  const [year, monthNo] = token.split("-").map((part) => Number(part));
  return new Date(Date.UTC(year, monthNo, 1));
}

function rowOnOrBeforeMonthEnd(row, month, dateField = "create_time") {
  if (!month) return true;
  const value = row[dateField] || row.create_time;
  if (!value) return true;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return true;
  return date < monthEndExclusive(month);
}

function addStockQuantity(stockMap, materialCode, quantity) {
  const code = String(materialCode || "").trim();
  if (!code) return;
  stockMap.set(code, round2((stockMap.get(code) || 0) + Number(quantity || 0)));
}

function reportCell(value) {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
}

function escapeHtml(value) {
  return reportCell(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function htmlTable(columns, rows) {
  const head = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const body = (rows.length ? rows : [{}]).map((row) =>
    `<tr>${columns.map((column) => `<td>${escapeHtml(rows.length ? row[column.key] : "-")}</td>`).join("")}</tr>`
  ).join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

async function getMonthlyRows(warehouseCode, month = "") {
  const where = { warehouse_code: warehouseCode };
  if (month) {
    const [year, monthNo] = month.split("-");
    where.monthly_year = Number(year);
    where.monthly_month = Number(monthNo);
  }
  return WarehouseMonthlyRecord.findAll({
    where,
    order: [["operate_time", "ASC"], ["id", "ASC"]],
  });
}

function latestMonthlyAction(rows) {
  return rows
    .filter((item) => MONTHLY_ACTIONS.has(item.monthly_type) && (item.monthly_status || "success") === "success")
    .sort((a, b) => new Date(a.operate_time || 0).getTime() - new Date(b.operate_time || 0).getTime())
    .pop() || null;
}

async function getLatestClosedMonth(warehouseCode) {
  const rows = await WarehouseMonthlyRecord.findAll({
    where: { warehouse_code: warehouseCode, monthly_type: "close", monthly_status: "success" },
    order: [["monthly_year", "DESC"], ["monthly_month", "DESC"], ["operate_time", "DESC"]],
  });
  return rows[0] || null;
}

async function hasWarehouseBusinessAfterMonth(warehouseCode, month) {
  const checks = [
    [DepartmentMaterialApply, "parent_warehouse_code", "apply_time"],
    [FirstWarehouseInbound, "warehouse_code", "inbound_time"],
    [FirstWarehouseOutbound, "warehouse_code", "outbound_time"],
    [FirstWarehouseCheckMain, "warehouse_code", "check_date"],
    [FirstWarehouseReturnMain, "warehouse_code", "return_date"],
    [FirstWarehouseLossMain, "warehouse_code", "loss_date"],
    [FirstWarehouseOverplusMain, "warehouse_code", "overflow_date"],
  ];
  for (const [model, warehouseField, dateField] of checks) {
    const rows = await model.findAll({ where: { delete_flag: 0, [warehouseField]: warehouseCode } });
    if (rows.some((row) => toIso(row[dateField] || row.create_time).slice(0, 7) > month)) return true;
  }
  return false;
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

function mapWarningConfig(row, extras = {}) {
  return {
    id: row.id,
    materialCode: row.material_code,
    materialName: extras.materialName || "",
    warehouseCode: row.warehouse_code,
    currentQty: extras.currentQty === undefined || extras.currentQty === null
      ? null
      : Number(extras.currentQty || 0),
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

function mapWarningRecord(row, extras = {}) {
  return {
    id: row.id,
    configId: row.config_id,
    materialCode: row.material_code,
    materialName: extras.materialName || "",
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
    checkType: row.check_type || "one-click-check",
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

function resolveNotifyChannel(notifyMode) {
  const mode = String(notifyMode || "system").trim().toLowerCase();
  if (mode === "sms") return "sms";
  return "system";
}

async function appendSystemNotification({
  recipientUserId = null,
  recipientCode = "",
  channel = "system",
  title,
  content,
  targetType,
  targetId,
  deliveryStatus = "delivered",
}) {
  if (!SystemNotification) return null;
  return SystemNotification.create({
    recipient_user_id: recipientUserId,
    recipient_code: recipientCode || "",
    notify_channel: channel,
    notify_title: title,
    notify_content: content,
    target_type: targetType,
    target_id: targetId,
    notify_status: "unread",
    delivery_status: deliveryStatus,
    create_time: now(),
    read_time: null,
    delete_flag: 0,
  });
}

async function sumDetailQuantity(mainModel, detailModel, idField, mainWhere, materialCode, quantityField) {
  const mains = await mainModel.findAll({ where: { delete_flag: 0, ...mainWhere } });
  const ids = mains.map((item) => item.id);
  if (!ids.length) return 0;
  const details = await detailModel.findAll({
    where: { [idField]: { [Op.in]: ids }, [Op.and]: [materialCodeWhere(materialCode)] },
  });
  return details.reduce((sum, row) => sum + Number(row[quantityField] || 0), 0);
}

export async function getCurrentStockQty(materialCode, warehouseCode) {
  const openings = await InventoryOpening.findAll({
    where: {
      [Op.and]: [materialCodeWhere(materialCode)],
      warehouse_code: warehouseCode,
      audit_status: { [Op.in]: Array.from(COMPLETED_STATUSES) },
      delete_flag: 0,
    },
  });

  const approved = { [Op.in]: Array.from(COMPLETED_STATUSES) };
  const openingQty = openings.reduce((sum, row) => sum + Number(row.opening_qty || 0), 0);
  const [inboundQty, outboundQty, returnQty, lossQty, overflowQty, stockCheckDiffQty] = await Promise.all([
    sumDetailQuantity(
      FirstWarehouseInbound,
      FirstWarehouseInboundDetail,
      "inbound_id",
      { warehouse_code: warehouseCode, inbound_status: approved },
      materialCode,
      "inbound_quantity"
    ),
    sumDetailQuantity(
      FirstWarehouseOutbound,
      FirstWarehouseOutboundDetail,
      "outbound_id",
      { warehouse_code: warehouseCode, outbound_status: approved },
      materialCode,
      "outbound_quantity"
    ),
    sumDetailQuantity(
      FirstWarehouseReturnMain,
      FirstWarehouseReturnDetail,
      "return_id",
      { warehouse_code: warehouseCode, return_status: approved },
      materialCode,
      "return_quantity"
    ),
    sumDetailQuantity(
      FirstWarehouseLossMain,
      FirstWarehouseLossDetail,
      "loss_id",
      { warehouse_code: warehouseCode, loss_status: approved },
      materialCode,
      "loss_quantity"
    ),
    sumDetailQuantity(
      FirstWarehouseOverplusMain,
      FirstWarehouseOverplusDetail,
      "overflow_id",
      { warehouse_code: warehouseCode, overflow_status: approved },
      materialCode,
      "overflow_quantity"
    ),
    sumDetailQuantity(
      FirstWarehouseCheckMain,
      FirstWarehouseCheckDetail,
      "check_id",
      { warehouse_code: warehouseCode, check_status: approved },
      materialCode,
      "diff_quantity"
    ),
  ]);

  return round2(openingQty + inboundQty - outboundQty - returnQty - lossQty + overflowQty + stockCheckDiffQty);
}

export async function listWarehouseStockMaterialsDirect(warehouseCode) {
  const normalizedWarehouseCode = normalizeText(warehouseCode, 20, "Warehouse code", true);
  const warehouse = await getWarehouseByCode(normalizedWarehouseCode);
  if (!warehouse || Number(warehouse.status) !== 1) throw new HttpError(400, "库房不存在或已停用");

  const materials = await MaterialArchive.findAll({
    where: { delete_flag: 0, status: 1 },
    include: [{ model: MaterialCategory, as: "category", attributes: ["category_name"], required: false }],
    order: [["material_name", "ASC"]],
  });

  const rows = await Promise.all(materials.map(async (item) => {
    const materialCode = String(item.material_code || "").trim();
    const currentQty = await getCurrentStockQty(materialCode, normalizedWarehouseCode);
    return {
      materialCode,
      name: item.material_name,
      specification: item.specification,
      unit: item.unit,
      price: Number(item.reference_price || 0),
      categoryName: item.category?.category_name || "",
      currentQty,
    };
  }));

  return rows.filter((item) => Number(item.currentQty || 0) > 0);
}

async function buildPendingIssues(month = "", warehouseCode = "") {
  const issues = [];
  for (const [moduleKey, model, , , statusField, codeField, dateField, warehouseField] of DATA_QUALITY_CHECKS) {
    const rows = await model.findAll({ where: { delete_flag: 0 } });
    for (const row of rows) {
      const status = String(row[statusField] || "").toLowerCase();
      if (!rowMatchesMonth(row, month, dateField)) continue;
      if (!rowMatchesWarehouse(row, warehouseCode, warehouseField)) continue;
      if (!status || COMPLETED_STATUSES.has(status) || COMPLETED_STATUSES.has(row[statusField])) continue;
      issues.push({
        moduleKey,
        orderNo: row[codeField],
        status: row[statusField],
        warehouseCode: warehouseField ? row[warehouseField] : "",
        reason: "存在未完成业务",
      });
    }
  }
  return issues;
}

async function countScopedBusinessRows(month = "", warehouseCode = "") {
  let count = 0;
  for (const [, model, , , , , dateField, warehouseField] of DATA_QUALITY_CHECKS) {
    const rows = await model.findAll({ where: { delete_flag: 0 } });
    count += rows.filter((row) =>
      rowMatchesMonth(row, month, dateField) &&
      rowMatchesWarehouse(row, warehouseCode, warehouseField)
    ).length;
  }
  return count;
}

async function buildDataQualityIssues(month = "", warehouseCode = "") {
  const issues = [];

  for (const [moduleKey, model, detailModel, idField, , codeField, dateField, warehouseField] of DATA_QUALITY_CHECKS) {
    const rows = await model.findAll({ where: { delete_flag: 0 } });
    for (const row of rows) {
      if (!rowMatchesMonth(row, month, dateField)) continue;
      if (!rowMatchesWarehouse(row, warehouseCode, warehouseField)) continue;

      const details = await detailModel.findAll({ where: { [idField]: row.id } });
      if (!details.length) {
        issues.push({
          moduleKey,
          orderNo: row[codeField],
          status: row.status || "",
          warehouseCode: warehouseField ? row[warehouseField] : "",
          reason: "业务明细缺失",
        });
        continue;
      }

      const badLine = details.find((line) => {
        const materialCode = String(line.material_code || "").trim();
        const quantityKey = Object.keys(line.dataValues || {}).find((key) => key.endsWith("_quantity") || key === "diff_quantity");
        const quantity = quantityKey ? Number(line[quantityKey]) : 0;
        return !materialCode || Number.isNaN(quantity) || (quantityKey !== "diff_quantity" && quantity < 0);
      });
      if (badLine) {
        issues.push({
          moduleKey,
          orderNo: row[codeField],
          status: row.status || "",
          warehouseCode: warehouseField ? row[warehouseField] : "",
          reason: "业务明细存在无效物资或数量",
        });
      }
    }
  }

  const warningConfigs = await StockWarningConfig.findAll({
    where: {
      delete_flag: 0,
      ...(warehouseCode ? { warehouse_code: warehouseCode } : {}),
    },
  });
  for (const config of warningConfigs) {
    const minStock = Number(config.min_stock ?? 0);
    const maxStock = Number(config.max_stock ?? 0);
    if (minStock < 0 || maxStock < 0 || minStock >= maxStock) {
      issues.push({
        moduleKey: "warningConfig",
        orderNo: `${config.material_code}/${config.warehouse_code}`,
        status: config.is_valid ? "valid" : "disabled",
        warehouseCode: config.warehouse_code,
        reason: "库存预警阈值无效",
      });
    }
  }

  return issues;
}

async function buildMonthlyBusinessSummary(month = "", warehouseCode = "") {
  const rows = [];
  for (const spec of MONTHLY_BUSINESS_REPORT_SPECS) {
    const data = await spec.model.findAll({ where: { delete_flag: 0, ...(warehouseCode ? { warehouse_code: warehouseCode } : {}) } });
    const scoped = data.filter((row) => rowMatchesMonth(row, month, spec.dateField));
    const completed = scoped.filter((row) => isCompletedStatus(row[spec.statusField]));
    let totalQuantity = 0;
    let totalAmount = 0;
    if (completed.length) {
      const details = await spec.detailModel.findAll({
        where: { [spec.idField]: { [Op.in]: completed.map((row) => row.id) } },
      });
      totalQuantity = details.reduce((sum, row) => sum + Number(row[spec.quantityField] || 0), 0);
      totalAmount = details.reduce((sum, row) => sum + Number(row[spec.amountField] || 0), 0);
    }
    rows.push({
      moduleKey: spec.moduleKey,
      businessType: spec.label,
      orderCount: scoped.length,
      completedCount: completed.length,
      pendingCount: scoped.length - completed.length,
      totalQuantity: round2(totalQuantity),
      totalAmount: round2(totalAmount),
    });
  }
  return rows;
}

async function buildMonthlyInventorySummary(month = "", warehouseCode = "") {
  const stockMap = new Map();
  const openings = await InventoryOpening.findAll({
    where: {
      warehouse_code: warehouseCode,
      audit_status: { [Op.in]: Array.from(COMPLETED_STATUSES) },
      delete_flag: 0,
    },
  });

  for (const row of openings) {
    if (rowOnOrBeforeMonthEnd(row, month, "create_time")) {
      addStockQuantity(stockMap, row.material_code, row.opening_qty);
    }
  }

  for (const spec of MONTHLY_INVENTORY_MOVEMENT_SPECS) {
    const mains = await spec.model.findAll({
      where: { warehouse_code: warehouseCode, delete_flag: 0 },
    });
    const ids = mains
      .filter((row) => isCompletedStatus(row[spec.statusField]) && rowOnOrBeforeMonthEnd(row, month, spec.dateField))
      .map((row) => row.id);
    if (!ids.length) continue;
    const details = await spec.detailModel.findAll({
      where: { [spec.idField]: { [Op.in]: ids } },
    });
    for (const line of details) {
      addStockQuantity(stockMap, line.material_code, spec.sign * Number(line[spec.quantityField] || 0));
    }
  }

  const materialCodes = Array.from(stockMap.keys());
  if (!materialCodes.length) return [];
  const materials = await MaterialArchive.findAll({
    where: { material_code: { [Op.in]: materialCodes }, delete_flag: 0 },
    include: [{ model: MaterialCategory, as: "category", attributes: ["category_name"], required: false }],
  });
  const materialByCode = new Map(materials.map((row) => [row.material_code, row]));

  return materialCodes
    .map((materialCode) => {
      const material = materialByCode.get(materialCode);
      const endingQuantity = round2(stockMap.get(materialCode) || 0);
      const referencePrice = round2(Number(material?.reference_price || 0));
      return {
        categoryName: material?.category?.category_name || "未分类",
        materialCode,
        materialName: material?.material_name || materialCode,
        specification: material?.specification || "",
        unit: material?.unit || "",
        endingQuantity,
        referencePrice,
        endingAmount: round2(endingQuantity * referencePrice),
      };
    })
    .filter((row) => Number(row.endingQuantity || 0) !== 0)
    .sort((a, b) => `${a.categoryName}${a.materialCode}`.localeCompare(`${b.categoryName}${b.materialCode}`, "zh-Hans-CN"));
}

function buildMonthlyTotals(businessSummary = [], inventorySummary = [], issues = []) {
  const businessByKey = new Map(businessSummary.map((row) => [row.moduleKey, row]));
  return {
    inboundQuantity: businessByKey.get("stockIn")?.totalQuantity || 0,
    inboundAmount: businessByKey.get("stockIn")?.totalAmount || 0,
    outboundQuantity: businessByKey.get("stockOut")?.totalQuantity || 0,
    outboundAmount: businessByKey.get("stockOut")?.totalAmount || 0,
    lossQuantity: businessByKey.get("lossOrder")?.totalQuantity || 0,
    lossAmount: businessByKey.get("lossOrder")?.totalAmount || 0,
    overflowQuantity: businessByKey.get("overflowOrder")?.totalQuantity || 0,
    overflowAmount: businessByKey.get("overflowOrder")?.totalAmount || 0,
    endingInventoryQuantity: round2(inventorySummary.reduce((sum, row) => sum + Number(row.endingQuantity || 0), 0)),
    endingInventoryAmount: round2(inventorySummary.reduce((sum, row) => sum + Number(row.endingAmount || 0), 0)),
    abnormalCount: issues.length,
  };
}

async function buildMonthlyReportPayload({ warehouse, warehouseCode, month, action, actor, issues = null, generatedAt = null }) {
  const normalizedIssues = Array.isArray(issues)
    ? issues
    : [
        ...(await buildPendingIssues(month, warehouseCode)),
        ...(await buildDataQualityIssues(month, warehouseCode)),
      ];
  const [businessSummary, inventorySummary] = await Promise.all([
    buildMonthlyBusinessSummary(month, warehouseCode),
    buildMonthlyInventorySummary(month, warehouseCode),
  ]);
  return {
    reportType: "warehouse-monthly",
    generatedAt: generatedAt || now().toISOString(),
    warehouseCode,
    warehouseName: warehouse?.warehouse_name || warehouseCode,
    month,
    action,
    actionLabel: MONTHLY_ACTION_LABELS[action] || action,
    actor,
    businessSummary,
    inventorySummary,
    issues: normalizedIssues.map((item) => ({
      moduleKey: item.moduleKey,
      moduleName: MODULE_REPORT_LABELS[item.moduleKey] || item.moduleKey,
      orderNo: item.orderNo,
      status: item.status,
      warehouseCode: item.warehouseCode,
      reason: item.reason,
    })),
    totals: buildMonthlyTotals(businessSummary, inventorySummary, normalizedIssues),
  };
}

function buildMonthlyReportWorkbook(report) {
  const metaRows = [
    { label: "库房", value: `${report.warehouseCode} / ${report.warehouseName}` },
    { label: "月份", value: report.month },
    { label: "操作类型", value: report.actionLabel },
    { label: "操作人", value: report.actor },
    { label: "生成时间", value: report.generatedAt },
    { label: "异常记录数", value: report.totals.abnormalCount },
  ];
  const totalsRows = [
    { label: "入库总数量", value: report.totals.inboundQuantity },
    { label: "入库总金额", value: report.totals.inboundAmount },
    { label: "出库总数量", value: report.totals.outboundQuantity },
    { label: "出库总金额", value: report.totals.outboundAmount },
    { label: "报损总数量", value: report.totals.lossQuantity },
    { label: "报损总金额", value: report.totals.lossAmount },
    { label: "报溢总数量", value: report.totals.overflowQuantity },
    { label: "报溢总金额", value: report.totals.overflowAmount },
    { label: "期末库存数量", value: report.totals.endingInventoryQuantity },
    { label: "期末库存金额", value: report.totals.endingInventoryAmount },
  ];
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: "Microsoft YaHei", Arial, sans-serif; }
    table { border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #888; padding: 6px 8px; mso-number-format: "\\@"; }
    th { background: #f2f2f2; font-weight: 700; }
    h2, h3 { margin: 12px 0 8px; }
  </style>
</head>
<body>
  <h2>库房月结报表</h2>
  ${htmlTable([{ key: "label", label: "项目" }, { key: "value", label: "内容" }], metaRows)}
  <h3>金额数量汇总</h3>
  ${htmlTable([{ key: "label", label: "指标" }, { key: "value", label: "数值" }], totalsRows)}
  <h3>月度业务汇总</h3>
  ${htmlTable([
    { key: "businessType", label: "业务类型" },
    { key: "orderCount", label: "单据数" },
    { key: "completedCount", label: "已完成数" },
    { key: "pendingCount", label: "未完成数" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
  ], report.businessSummary)}
  <h3>库存汇总</h3>
  ${htmlTable([
    { key: "categoryName", label: "物资类别" },
    { key: "materialCode", label: "物资编码" },
    { key: "materialName", label: "物资名称" },
    { key: "specification", label: "规格" },
    { key: "unit", label: "单位" },
    { key: "endingQuantity", label: "期末库存数量" },
    { key: "referencePrice", label: "参考单价" },
    { key: "endingAmount", label: "期末库存金额" },
  ], report.inventorySummary)}
  <h3>异常业务记录</h3>
  ${htmlTable([
    { key: "moduleName", label: "业务模块" },
    { key: "orderNo", label: "单号" },
    { key: "status", label: "状态" },
    { key: "warehouseCode", label: "库房" },
    { key: "reason", label: "异常原因" },
  ], report.issues)}
</body>
</html>`;
  return Buffer.from(`\uFEFF${html}`, "utf8");
}

function safeFilePart(value) {
  return String(value || "unknown").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "unknown";
}

async function writeMonthlyReportFile({ warehouse, warehouseCode, month, action, actor, issues }) {
  await fs.mkdir(monthlyReportDir, { recursive: true });
  const fileName = `warehouse-monthly-${safeFilePart(warehouseCode)}-${safeFilePart(month)}-${safeFilePart(action)}-${Date.now()}.xls`;
  const filePath = path.join(monthlyReportDir, fileName);
  const report = await buildMonthlyReportPayload({ warehouse, warehouseCode, month, action, actor, issues });
  await fs.writeFile(filePath, buildMonthlyReportWorkbook(report));
  return `warehouse-monthly/${fileName}`;
}

async function removeMonthlyReportFile(reportUrl) {
  const fileName = path.basename(String(reportUrl || "").trim());
  if (!fileName) return false;
  try {
    await fs.unlink(path.join(monthlyReportDir, fileName));
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

export async function getBusinessOverviewDirect() {
  const [
    materials,
    suppliers,
    warehouses,
    dictionaries,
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
    users,
    organizations,
    userRoles,
  ] = await Promise.all([
    MaterialArchive.findAll({
      where: { delete_flag: 0 },
      include: [{ model: MaterialCategory, as: "category", attributes: ["id", "category_name"], required: false }],
      order: [["id", "DESC"]],
    }),
    EnterpriseArchive.findAll({ where: { delete_flag: 0, enterprise_type: "supplier" }, order: [["id", "DESC"]] }),
    FirstWarehouseArchive.findAll({ where: { delete_flag: 0 }, order: [["id", "DESC"]] }),
    BaseDictionary.findAll({ where: { delete_flag: 0, status: 1 }, order: [["id", "DESC"]] }),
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
    SysUser.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysOrg.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysUserRole.findAll({
      include: [{ model: SysRole, as: "role", attributes: ["role_name"], required: false }],
      order: [["user_id", "ASC"]],
    }),
  ]);

  const orgNameById = new Map(organizations.map((item) => [Number(item.id), item.org_name]));
  const roleNamesByUserId = new Map();
  for (const binding of userRoles) {
    const userId = Number(binding.user_id);
    const roleName = binding.role?.role_name;
    if (!roleName) continue;
    if (!roleNamesByUserId.has(userId)) roleNamesByUserId.set(userId, []);
    roleNamesByUserId.get(userId).push(roleName);
  }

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
    users: users.map((item) => ({
      id: item.id,
      username: item.username,
      realName: item.real_name,
      orgId: item.org_id,
      orgName: orgNameById.get(Number(item.org_id)) || "",
      status: item.status,
      roleNames: roleNamesByUserId.get(Number(item.id)) || [],
    })),
    organizations: organizations.map((item) => ({
      id: item.id,
      orgCode: item.org_code,
      orgName: item.org_name,
      parentId: item.parent_id,
    })),
    warehouses: (await Promise.all(warehouses.map((item) => ensureWarehouseSealState(item)))).map(mapWarehouseSummary),
    dictionaries: dictionaries.map((item) => ({
      id: item.id,
      code: item.dict_code,
      name: item.dict_name,
      dictType: item.dict_type,
      dictSource: item.dict_source || "",
      status: item.status,
      enabled: item.status,
      remark: item.remark || "",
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
  const materialMap = await getMaterialMap(rows.map((row) => row.material_code));
  return Promise.all(rows.map(async (row) =>
    mapWarningConfig(row, {
      materialName: materialNameOf(materialMap.get(row.material_code)),
      currentQty: await getCurrentStockQty(row.material_code, row.warehouse_code),
    })
  ));
}

export async function saveWarningConfigDirect(payload) {
  const materialCode = normalizeText(payload.materialCode, 20, "Material code", true);
  const warehouseCode = normalizeText(payload.warehouseCode, 20, "Warehouse code", true);
  const minQty = Number(payload.minQty);
  const maxQty = Number(payload.maxQty);
  if (minQty < 0 || maxQty < 0) throw new HttpError(400, "预警库存数量不能为负数");
  if (minQty >= maxQty) throw new HttpError(400, "最低库存必须小于最高库存");

  const [material, warehouse] = await Promise.all([
    getMaterialByCode(materialCode),
    getWarehouseByCode(warehouseCode),
  ]);
  if (!material || Number(material.status) !== 1) throw new HttpError(400, "物资不存在或已停用");
  if (!warehouse || Number(warehouse.status) !== 1) throw new HttpError(400, "库房不存在或已停用");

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
  return mapWarningConfig(row, {
    materialName: materialNameOf(material),
    currentQty: await getCurrentStockQty(materialCode, warehouseCode),
  });
}

export async function deleteWarningConfigDirect(id) {
  const row = await StockWarningConfig.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "预警配置不存在");
  await row.update({ delete_flag: 1, is_valid: 0, update_time: now() });
  await appendBusinessLog("deleteWarningConfig", "warehouse", row.id, `${row.material_code}:${row.warehouse_code}`, "system");
  const material = await getMaterialByCode(row.material_code);
  return mapWarningConfig(row, {
    materialName: materialNameOf(material),
    currentQty: await getCurrentStockQty(row.material_code, row.warehouse_code),
  });
}

export async function runWarningScanDirect(options = {}) {
  const actor = options.actor || "system";
  const source = options.source || "manual";
  const scopedWarehouseCodes = Array.isArray(options.warehouseCodes)
    ? new Set(options.warehouseCodes.map((item) => String(item || "").trim()).filter(Boolean))
    : null;
  const configs = await StockWarningConfig.findAll({
    where: { delete_flag: 0, is_valid: 1 },
    order: [["id", "DESC"]],
  });

  const records = [];
  for (const config of configs) {
    if (scopedWarehouseCodes && !scopedWarehouseCodes.has(String(config.warehouse_code || ""))) {
      continue;
    }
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

    let shouldNotify = false;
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
      shouldNotify = true;
    } else {
      shouldNotify = row.warning_type !== warningType;
      await row.update({
        warning_type: warningType,
        current_stock_qty: currentQty,
        warning_time: now(),
      });
    }

    if (shouldNotify) {
      const [material, warehouse] = await Promise.all([
        getMaterialByCode(config.material_code),
        getWarehouseByCode(config.warehouse_code),
      ]);
      const notifyChannel = resolveNotifyChannel(config.notify_mode);
      const warningTypeText = warningType === "low" ? "\u4f4e\u5e93\u5b58" : "\u8d85\u4e0a\u9650";
      const notification = await appendSystemNotification({
        recipientUserId: warehouse?.manager_user_id || null,
        recipientCode: warehouse?.manager_user_id ? String(warehouse.manager_user_id) : config.warehouse_code,
        channel: notifyChannel,
        title: "\u5e93\u5b58\u9884\u8b66\u901a\u77e5",
        content: `${warehouse?.warehouse_name || config.warehouse_code} ${config.material_code}/${materialNameOf(material) || "-"} \u5f53\u524d\u5e93\u5b58 ${currentQty}\uff0c\u89e6\u53d1${warningTypeText}\u9884\u8b66\u3002`,
        targetType: "stockWarningRecord",
        targetId: row.id,
        deliveryStatus: notifyChannel === "sms" ? "pending_gateway" : "delivered",
      });
      await appendBusinessLog(
        "stockWarningNotify",
        "stockWarningRecord",
        row.id,
        `${source}:${notifyChannel}:${notification?.id || "-"}:${config.material_code}:${config.warehouse_code}:${warningType}:${currentQty}`,
        actor
      );
    }

    const material = await getMaterialByCode(config.material_code);
    records.push(mapWarningRecord(row, { materialName: materialNameOf(material) }));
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
  const materialMap = await getMaterialMap(rows.map((row) => row.material_code));
  const data = rows.map((row) =>
    mapWarningRecord(row, { materialName: materialNameOf(materialMap.get(row.material_code)) })
  );
  const keyword = String(query.keyword || "").trim().toLowerCase();
  if (!keyword) return data;
  return data.filter((item) =>
    JSON.stringify(item).toLowerCase().includes(keyword)
  );
}

export async function handleWarningRecordDirect(id, payload = {}) {
  const row = await StockWarningRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "预警记录不存在");
  if (row.warning_status === "handled") throw new HttpError(400, "预警记录已处理");
  await row.update({
    warning_status: "handled",
    handle_user: payload.actor || "system",
    handle_time: now(),
    handle_remark: normalizeText(payload.remark, 100, "Handle remark"),
  });
  const material = await getMaterialByCode(row.material_code);
  return mapWarningRecord(row, { materialName: materialNameOf(material) });
}

export async function deleteWarningRecordDirect(id) {
  const row = await StockWarningRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "预警记录不存在");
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
  const warehouseCode = String(payload.warehouseCode || "").trim();
  const scope = payload.scope || (warehouseCode ? "warehouse" : "all");
  const checkType = String(payload.checkType || "one-click-check").trim();
  const scopedWarehouseCode = scope === "warehouse" ? warehouseCode : "";
  if (scope === "warehouse" && !(await getWarehouseByCode(scopedWarehouseCode))) {
    throw new HttpError(400, "库房不存在或已停用");
  }
  const pendingIssues = checkType === "data-quality" ? [] : await buildPendingIssues(month, scopedWarehouseCode);
  const dataIssues = checkType === "pending-business" ? [] : await buildDataQualityIssues(month, scopedWarehouseCode);
  const businessCount = await countScopedBusinessRows(month, scopedWarehouseCode);
  const issues = [...pendingIssues, ...dataIssues];
  const row = await WarehouseCheckReport.create({
    check_scope: scope,
    warehouse_code: scopedWarehouseCode || null,
    check_type: checkType,
    check_result: issues.length ? "abnormal" : "normal",
    abnormal_count: issues.length,
    report_content: JSON.stringify({ month, businessCount, issues }),
    suggestion: issues.length
      ? "\u8bf7\u5148\u5904\u7406\u672a\u5b8c\u6210\u4e1a\u52a1\u548c\u6570\u636e\u8d28\u91cf\u95ee\u9898\uff0c\u518d\u6267\u884c\u6708\u7ed3\u3002"
      : businessCount
        ? "\u672a\u53d1\u73b0\u5f85\u5904\u7406\u95ee\u9898\u3002"
        : "\u5f53\u524d\u8303\u56f4\u6682\u65e0\u4e1a\u52a1\u6570\u636e\u3002",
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
  const month = monthToken(normalizeText(payload.month, 7, "Month"));
  const isSuperAdmin = Boolean(
    currentUser?.roles?.some((role) => Number(role.id) === 1)
  );

  const warehouse = await getWarehouseByCode(warehouseCode);
  if (!warehouse) throw new HttpError(400, "库房不存在或已停用");

  if (MONTHLY_ACTIONS.has(action) && !flagAsNumber(warehouse.monthly_auth_flag)) {
    throw new HttpError(403, "当前库房未开启月结权限，请先在库房档案中勾选“是否具有月结权限”。");
  }

  const monthRows = await getMonthlyRows(warehouseCode, month);
  const latestAction = latestMonthlyAction(monthRows);
  if (action === "preClose" && latestAction?.monthly_type === "preClose") {
    throw new HttpError(400, "该库房本月已预月结");
  }
  if (action === "cancelPreClose" && latestAction?.monthly_type !== "preClose") {
    throw new HttpError(400, "仅已预月结月份可取消预月结");
  }
  if (["preClose", "close"].includes(action) && latestAction?.monthly_type === "close") {
    throw new HttpError(400, "该库房本月已正式月结");
  }
  if (action === "seal" && warehouse.warehouse_status === "sealed") {
    throw new HttpError(400, "该库房已暂封");
  }
  if (action === "unseal" && warehouse.warehouse_status !== "sealed") {
    throw new HttpError(400, "该库房未暂封，无需解封");
  }

  const openIssues = [
    ...(await buildPendingIssues(month, warehouseCode)),
    ...(await buildDataQualityIssues(month, warehouseCode)),
  ];
  if (["preClose", "close"].includes(action) && flagAsNumber(warehouse.unfinished_restrict_flag) && openIssues.length) {
    throw new HttpError(400, "存在未完成或异常业务，请先处理后再操作");
  }
  if (action === "reverse" && !isSuperAdmin) {
    throw new HttpError(403, "仅超级管理员可反月结");
  }
  if (action === "reverse") {
    if (latestAction?.monthly_type !== "close") {
      throw new HttpError(400, "仅正式月结月份可反月结");
    }
    const latestClosed = await getLatestClosedMonth(warehouseCode);
    if (!latestClosed) throw new HttpError(400, "没有可反月结的月结记录");
    const latestClosedMonth = `${latestClosed.monthly_year}-${String(latestClosed.monthly_month).padStart(2, "0")}`;
    if (latestClosedMonth !== month) {
      throw new HttpError(400, "只能反月结最近一次正式月结月份");
    }
    if (await hasWarehouseBusinessAfterMonth(warehouseCode, month)) {
      throw new HttpError(400, "月结后已产生后续业务，不能反月结");
    }
  }

  if (action === "preClose") {
    await warehouse.update({ warehouse_status: "preClosed", update_time: now() });
  } else if (action === "cancelPreClose") {
    await latestAction.update({
      monthly_status: "cancelled",
      remark: [latestAction.remark, normalizeText(payload.remark, 100, "Monthly remark") || "取消预月结"]
        .filter(Boolean)
        .join(" / "),
    });
    await warehouse.update({ warehouse_status: "normal", update_time: now() });
  } else if (action === "close") {
    await warehouse.update({
      warehouse_status: "closed",
      last_monthly_time: now(),
      update_time: now(),
    });
  } else if (action === "reverse") {
    const reportRemoved = await removeMonthlyReportFile(latestAction.report_url);
    const reversedRecordId = latestAction.id;
    await latestAction.destroy();
    const previousClosed = await getLatestClosedMonth(warehouseCode);
    await warehouse.update({
      warehouse_status: "normal",
      last_monthly_time: previousClosed?.operate_time || null,
      update_time: now(),
    });
    await appendBusinessLog(
      "monthlyAction",
      "warehouse",
      reversedRecordId,
      `${warehouseCode}:reverse:${month}:${reportRemoved ? "report-removed" : "report-missing"}`,
      actor
    );
    return {
      id: reversedRecordId,
      warehouseCode,
      month,
      action,
      actor,
      status: "success",
      operateTime: now().toISOString(),
      remark: normalizeText(payload.remark, 100, "Monthly remark") || "反月结",
      reportUrl: "",
      deleteFlag: 0,
    };
  } else if (action === "seal") {
    await warehouse.update({
      warehouse_status: "sealed",
      seal_start_time: now(),
      seal_end_time: payload.sealUntil ? new Date(payload.sealUntil) : null,
      update_time: now(),
    });
  } else if (action === "unseal") {
    await warehouse.update({
      warehouse_status: "normal",
      seal_start_time: null,
      seal_end_time: null,
      update_time: now(),
    });
  } else {
    throw new HttpError(400, "当前月结操作暂不支持");
  }

  const [year, monthNo] = (month || new Date().toISOString().slice(0, 7)).split("-");
  const reportUrl = await writeMonthlyReportFile({
    warehouse,
    warehouseCode,
    month,
    action,
    actor,
    issues: openIssues,
  });
  const row = await WarehouseMonthlyRecord.create({
    warehouse_code: warehouseCode,
    monthly_year: Number(year),
    monthly_month: Number(monthNo),
    monthly_type: action,
    operate_user: actor,
    monthly_status: "success",
    report_url: reportUrl,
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

async function rebuildMonthlyReportFile(row) {
  try {
    const month = `${row.monthly_year}-${String(row.monthly_month).padStart(2, "0")}`;
    const warehouse = await FirstWarehouseArchive.findOne({
      where: { warehouse_code: row.warehouse_code, delete_flag: 0 },
    });
    const nextReportUrl = await writeMonthlyReportFile({
      warehouse,
      warehouseCode: row.warehouse_code,
      month,
      action: row.monthly_type,
      actor: row.operate_user || "system",
    });
    await row.update({ report_url: nextReportUrl });
    return path.join(monthlyReportDir, path.basename(nextReportUrl));
  } catch (error) {
    throw error;
  }
}

async function ensureMonthlyReportPath(row) {
  const reportUrl = String(row.report_url || "").trim();
  if (!reportUrl) throw new HttpError(404, "月结报表文件不存在");
  const fileName = path.basename(reportUrl);
  let filePath = path.join(monthlyReportDir, fileName);
  if (path.extname(fileName).toLowerCase() !== ".xls") {
    return rebuildMonthlyReportFile(row);
  }
  try {
    await fs.access(filePath);
  } catch {
    filePath = await rebuildMonthlyReportFile(row);
  }
  return filePath;
}

async function monthlyReportPayloadFromRow(row) {
  const month = `${row.monthly_year}-${String(row.monthly_month).padStart(2, "0")}`;
  const warehouse = await FirstWarehouseArchive.findOne({
    where: { warehouse_code: row.warehouse_code, delete_flag: 0 },
  });
  return buildMonthlyReportPayload({
    warehouse,
    warehouseCode: row.warehouse_code,
    month,
    action: row.monthly_type,
    actor: row.operate_user || "system",
    generatedAt: toIso(row.operate_time) || now().toISOString(),
  });
}

export async function getMonthlyReportPreviewDirect(id) {
  const row = await WarehouseMonthlyRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "月结记录不存在");
  if (String(row.report_url || "").trim()) await ensureMonthlyReportPath(row);
  const report = await monthlyReportPayloadFromRow(row);
  return { ...report, reportUrl: row.report_url || "" };
}

export async function downloadMonthlyReportDirect(id) {
  const row = await WarehouseMonthlyRecord.findOne({ where: { id: Number(id) } });
  if (!row) throw new HttpError(404, "月结记录不存在");
  const filePath = await ensureMonthlyReportPath(row);
  return { fileName: path.basename(filePath), filePath };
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
    let existing = null;
    if (order.id != null) {
      existing = await spec.model.findOne({ where: { id: Number(order.id) }, transaction });
    }
    if (!existing) {
      existing = await spec.model.findOne({
        where: { [spec.whereKey]: order.orderNo },
        transaction,
      });
    }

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
