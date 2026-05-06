import { Op } from "sequelize";
import models, { sequelize } from "../models/index.js";

const {
  DepartmentApplyApproval,
  DepartmentMaterialApply,
  FirstWarehouseCheckApproval,
  FirstWarehouseCheckMain,
  FirstWarehouseInbound,
  FirstWarehouseInboundApproval,
  FirstWarehouseLossApproval,
  FirstWarehouseLossMain,
  FirstWarehouseOutbound,
  FirstWarehouseOutboundApproval,
  FirstWarehouseOverplusApproval,
  FirstWarehouseOverplusMain,
  FirstWarehouseReturnApproval,
  FirstWarehouseReturnMain,
  ProcurementApproval,
  ProcurementOrder,
  SysOperationLog,
} = models;

const APPROVAL_SPECS = [
  {
    moduleKey: "purchase",
    moduleLabel: "采购订单",
    orderModel: ProcurementOrder,
    approvalModel: ProcurementApproval,
    orderIdField: "order_id",
    orderNoField: "order_no",
    statusField: "order_status",
  },
  {
    moduleKey: "requisition",
    moduleLabel: "科室请领",
    orderModel: DepartmentMaterialApply,
    approvalModel: DepartmentApplyApproval,
    orderIdField: "apply_id",
    orderNoField: "apply_no",
    statusField: "apply_status",
  },
  {
    moduleKey: "stockIn",
    moduleLabel: "一级库入库",
    orderModel: FirstWarehouseInbound,
    approvalModel: FirstWarehouseInboundApproval,
    orderIdField: "inbound_id",
    orderNoField: "inbound_no",
    statusField: "inbound_status",
  },
  {
    moduleKey: "stockOut",
    moduleLabel: "一级库出库",
    orderModel: FirstWarehouseOutbound,
    approvalModel: FirstWarehouseOutboundApproval,
    orderIdField: "outbound_id",
    orderNoField: "outbound_no",
    statusField: "outbound_status",
  },
  {
    moduleKey: "stockCheck",
    moduleLabel: "一级库盘点",
    orderModel: FirstWarehouseCheckMain,
    approvalModel: FirstWarehouseCheckApproval,
    orderIdField: "check_id",
    orderNoField: "check_no",
    statusField: "check_status",
  },
  {
    moduleKey: "returnOrder",
    moduleLabel: "一级库退货",
    orderModel: FirstWarehouseReturnMain,
    approvalModel: FirstWarehouseReturnApproval,
    orderIdField: "return_id",
    orderNoField: "return_no",
    statusField: "return_status",
  },
  {
    moduleKey: "lossOrder",
    moduleLabel: "一级库报损",
    orderModel: FirstWarehouseLossMain,
    approvalModel: FirstWarehouseLossApproval,
    orderIdField: "loss_id",
    orderNoField: "loss_no",
    statusField: "loss_status",
  },
  {
    moduleKey: "overflowOrder",
    moduleLabel: "一级库报溢",
    orderModel: FirstWarehouseOverplusMain,
    approvalModel: FirstWarehouseOverplusApproval,
    orderIdField: "overflow_id",
    orderNoField: "overflow_no",
    statusField: "overflow_status",
  },
];

function normalizeApprovalResult(value) {
  const text = String(value || "").trim().toLowerCase();
  if (["approved", "pass", "passed", "通过"].includes(text)) return "approved";
  if (["rejected", "reject", "驳回"].includes(text)) return "rejected";
  return "";
}

function nodeOrderOf(row) {
  const nodeOrder = Number(row.node_order);
  const legacyOrder = Number(row.approval_node);
  if (Number.isFinite(nodeOrder) && nodeOrder > 0) return nodeOrder;
  if (Number.isFinite(legacyOrder) && legacyOrder > 0) return legacyOrder;
  return Number(row.id || 0);
}

function groupBy(items, keyFn) {
  const groups = new Map();
  for (const item of items) {
    const key = keyFn(item);
    const list = groups.get(key) || [];
    list.push(item);
    groups.set(key, list);
  }
  return groups;
}

function resolveNodeState(rows) {
  const results = rows.map((row) => normalizeApprovalResult(row.approval_result));
  if (results.includes("rejected")) return "rejected";
  const approvedCount = results.filter((item) => item === "approved").length;
  const mode = rows[0]?.approval_mode === "parallel" ? "parallel" : "serial";
  if (mode === "parallel") return approvedCount > 0 && approvedCount === rows.length ? "approved" : "pending";
  return approvedCount > 0 ? "approved" : "pending";
}

function currentPendingNode(rows) {
  const nodeGroups = Array.from(groupBy(rows, (row) => nodeOrderOf(row)).values())
    .sort((a, b) => nodeOrderOf(a[0]) - nodeOrderOf(b[0]));
  return nodeGroups.find((group) => resolveNodeState(group) === "pending") || null;
}

function earliestCreateTime(rows) {
  return rows
    .map((row) => new Date(row.create_time))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((a, b) => a.getTime() - b.getTime())[0] || null;
}

function isTimedOut(rows, nowDate) {
  const limit = Number(rows[0]?.approval_time_limit);
  const start = earliestCreateTime(rows);
  if (!Number.isFinite(limit) || limit <= 0 || !start) return false;
  return nowDate.getTime() > start.getTime() + limit * 60 * 60 * 1000;
}

function reminderContent(spec, order, row, rows) {
  const nodeName = row.node_name || row.approval_node || nodeOrderOf(row);
  const limit = Number(row.approval_time_limit);
  const orderNo = order?.[spec.orderNoField] || row[spec.orderIdField];
  const pendingApprovers = rows
    .filter((item) => !normalizeApprovalResult(item.approval_result))
    .map((item) => item.approver)
    .filter(Boolean)
    .join(", ");
  return `审批超时提醒：${spec.moduleLabel} ${orderNo} 的节点「${nodeName}」已超过 ${limit} 小时未处理，待审批人：${pendingApprovers || row.approver}`;
}

async function scanModuleTimeoutReminders(spec, nowDate) {
  const orders = await spec.orderModel.findAll({
    where: { [spec.statusField]: "approving", delete_flag: 0 },
    attributes: ["id", spec.orderNoField],
    raw: true,
  });
  if (!orders.length) return [];

  const orderById = new Map(orders.map((order) => [Number(order.id), order]));
  const rows = await spec.approvalModel.findAll({
    where: {
      [spec.orderIdField]: Array.from(orderById.keys()),
      approval_time_limit: { [Op.gt]: 0 },
    },
    order: [[spec.orderIdField, "ASC"], ["node_order", "ASC"], ["id", "ASC"]],
  });

  const reminders = [];
  for (const [orderId, orderRows] of groupBy(rows, (row) => Number(row[spec.orderIdField])).entries()) {
    const currentRows = currentPendingNode(orderRows);
    if (!currentRows || !isTimedOut(currentRows, nowDate)) continue;

    const pendingRows = currentRows.filter(
      (row) => !normalizeApprovalResult(row.approval_result) && Number(row.timeout_reminded || 0) !== 1
    );
    if (!pendingRows.length) continue;

    const order = orderById.get(orderId);
    for (const row of pendingRows) {
      reminders.push({
        spec,
        order,
        row,
        rows: currentRows,
      });
    }
  }
  return reminders;
}

export async function scanWorkflowTimeoutReminders(nowDate = new Date()) {
  const reminderGroups = await Promise.all(
    APPROVAL_SPECS.map((spec) => scanModuleTimeoutReminders(spec, nowDate))
  );
  const reminders = reminderGroups.flat();
  if (!reminders.length) return { scannedAt: nowDate.toISOString(), remindedCount: 0, reminders: [] };

  await sequelize.transaction(async (transaction) => {
    for (const reminder of reminders) {
      const { spec, row, order, rows } = reminder;
      const [affectedCount] = await spec.approvalModel.update(
        { timeout_reminded: 1, timeout_remind_time: nowDate },
        {
          where: {
            id: row.id,
            timeout_reminded: { [Op.ne]: 1 },
            approval_result: { [Op.in]: ["", "pending"] },
          },
          transaction,
        }
      );
      if (!affectedCount) continue;
      await SysOperationLog.create(
        {
          operate_user: "system",
          operate_type: "workflowTimeoutReminder",
          target_type: "approvalTimeout",
          target_id: row.id,
          operate_content: reminderContent(spec, order, row, rows),
          ip_address: "scheduler",
          operate_time: nowDate,
        },
        { transaction }
      );
    }
  });

  return {
    scannedAt: nowDate.toISOString(),
    remindedCount: reminders.length,
    reminders: reminders.map(({ spec, row, order }) => ({
      moduleKey: spec.moduleKey,
      orderNo: order?.[spec.orderNoField] || "",
      approvalId: row.id,
      approver: row.approver,
      nodeOrder: nodeOrderOf(row),
    })),
  };
}
