import models, { sequelize } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";

const { AppWorkflowNode, SysUser } = models;

function now() {
  return new Date();
}

function groupWorkflowRows(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.node_order}::${row.node_name}::${row.approval_mode}`;
    const current = groups.get(key) || {
      node: Number(row.node_order),
      name: row.node_name,
      approvers: [],
      mode: row.approval_mode || "serial",
      approvalTimeLimit: row.approval_time_limit == null ? null : Number(row.approval_time_limit),
      version: Number(row.version || 1),
      isLatest: Number(row.is_latest ?? 1) === 1,
    };
    current.approvers.push(row.approver);
    groups.set(key, current);
  }
  return Array.from(groups.values()).sort((a, b) => a.node - b.node);
}

async function assertApproversExist(approvers) {
  const uniqueApprovers = [...new Set(approvers.map((item) => String(item || "").trim()).filter(Boolean))];
  if (!uniqueApprovers.length) return;

  const users = await SysUser.findAll({
    where: {
      username: uniqueApprovers,
      status: 1,
      delete_flag: 0,
    },
  });
  const validNames = new Set(users.map((user) => user.username));
  const missingNames = uniqueApprovers.filter((name) => !validNames.has(name));

  if (missingNames.length) {
    throw new HttpError(400, `审批人账号不存在或已停用：${missingNames.join(", ")}`);
  }
}

export async function getWorkflow(scope, moduleKey) {
  const rows = await AppWorkflowNode.findAll({
    where: { scope, module_key: moduleKey, is_latest: 1, delete_flag: 0 },
    order: [["node_order", "ASC"], ["id", "ASC"]],
  });
  return groupWorkflowRows(rows);
}

export async function listWorkflowMap(scope) {
  const rows = await AppWorkflowNode.findAll({
    where: { scope, is_latest: 1, delete_flag: 0 },
    order: [["module_key", "ASC"], ["node_order", "ASC"], ["id", "ASC"]],
  });

  const result = {};
  const grouped = new Map();
  for (const row of rows) {
    const list = grouped.get(row.module_key) || [];
    list.push(row);
    grouped.set(row.module_key, list);
  }

  for (const [moduleKey, moduleRows] of grouped.entries()) {
    result[moduleKey] = groupWorkflowRows(moduleRows);
  }
  return result;
}

export async function saveWorkflow(scope, moduleKey, workflow) {
  if (!Array.isArray(workflow) || workflow.length === 0) {
    throw new HttpError(400, "Workflow cannot be empty");
  }

  const rows = workflow.flatMap((node, index) => {
    const nodeOrder = Number(node.node || index + 1);
    const nodeName = String(node.name || "").trim();
    const approvalMode = node.mode === "parallel" ? "parallel" : "serial";
    const approvalTimeLimit = Number(node.approvalTimeLimit);
    const approvers = Array.isArray(node.approvers)
      ? node.approvers.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

    if (!nodeName) {
      throw new HttpError(400, "Workflow node name is required");
    }
    if (!approvers.length) {
      throw new HttpError(400, "Workflow approvers cannot be empty");
    }
    if (node.approvalTimeLimit != null && (!Number.isInteger(approvalTimeLimit) || approvalTimeLimit <= 0)) {
      throw new HttpError(400, "Workflow approval time limit must be a positive integer");
    }

    return approvers.map((approver) => ({
      scope,
      module_key: moduleKey,
      node_order: nodeOrder,
      node_name: nodeName,
      approver,
      approval_mode: approvalMode,
      approval_time_limit: node.approvalTimeLimit == null ? null : approvalTimeLimit,
      delete_flag: 0,
    }));
  });

  await assertApproversExist(rows.map((row) => row.approver));

  await sequelize.transaction(async (transaction) => {
    const maxVersion = await AppWorkflowNode.max("version", {
      where: { scope, module_key: moduleKey },
      transaction,
    });
    const nextVersion = Number(maxVersion || 0) + 1;
    const timestamp = now();

    await AppWorkflowNode.update(
      { is_latest: 0, update_time: timestamp },
      { where: { scope, module_key: moduleKey, is_latest: 1, delete_flag: 0 }, transaction }
    );

    await AppWorkflowNode.bulkCreate(
      rows.map((row) => ({
        ...row,
        version: nextVersion,
        is_latest: 1,
        enabled: 1,
        create_time: timestamp,
        update_time: timestamp,
      })),
      { transaction }
    );
  });
  return getWorkflow(scope, moduleKey);
}
