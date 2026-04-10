import models from "../models/index.js";
import { HttpError } from "../utils/httpError.js";

const { AppWorkflowNode } = models;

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
    };
    current.approvers.push(row.approver);
    groups.set(key, current);
  }
  return Array.from(groups.values()).sort((a, b) => a.node - b.node);
}

export async function getWorkflow(scope, moduleKey) {
  const rows = await AppWorkflowNode.findAll({
    where: { scope, module_key: moduleKey, delete_flag: 0 },
    order: [["node_order", "ASC"], ["id", "ASC"]],
  });
  return groupWorkflowRows(rows);
}

export async function listWorkflowMap(scope) {
  const rows = await AppWorkflowNode.findAll({
    where: { scope, delete_flag: 0 },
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

  await AppWorkflowNode.destroy({
    where: { scope, module_key: moduleKey },
  });

  const rows = workflow.flatMap((node, index) => {
    const nodeOrder = Number(node.node || index + 1);
    const nodeName = String(node.name || "").trim();
    const approvalMode = node.mode === "parallel" ? "parallel" : "serial";
    const approvers = Array.isArray(node.approvers)
      ? node.approvers.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

    if (!nodeName) {
      throw new HttpError(400, "Workflow node name is required");
    }
    if (!approvers.length) {
      throw new HttpError(400, "Workflow approvers cannot be empty");
    }

    return approvers.map((approver) => ({
      scope,
      module_key: moduleKey,
      node_order: nodeOrder,
      node_name: nodeName,
      approver,
      approval_mode: approvalMode,
      enabled: 1,
      create_time: now(),
      update_time: now(),
      delete_flag: 0,
    }));
  });

  await AppWorkflowNode.bulkCreate(rows);
  return getWorkflow(scope, moduleKey);
}
