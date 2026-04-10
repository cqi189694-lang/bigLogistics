import models, { sequelize } from "../models/index.js";
import { prdModules } from "../config/prdModules.js";
import { listWorkflowMap } from "../services/workflowService.js";

const {
  AppModuleRecord,
  AppModuleTemplate,
  ReportOperationLog,
  ReportQueryPreference,
} = models;

const DIRECT_MODULES = new Set([
  "users",
  "organizations",
  "roles",
  "permissions",
  "enterprise-dict",
  "material-categories",
  "material-master",
  "material-supplier-catalog",
  "warehouse-archives",
  "base-dictionaries",
  "inventory-opening",
  "accounting-periods",
  "document-number-rules",
  "purchase-orders",
  "requisitions",
  "stock-in-orders",
  "stock-out-orders",
  "stock-check-orders",
  "return-orders",
  "loss-orders",
  "overflow-orders",
  "stock-warning-records",
]);

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapRecord(row) {
  return {
    id: row.id,
    code: row.record_code || "",
    name: row.record_name || "",
    status: row.status == null ? 1 : row.status,
    bizStatus: row.biz_status || "draft",
    ...(row.record_data || {}),
    deleteFlag: row.delete_flag,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
  };
}

function mapTemplate(row) {
  return {
    id: row.id,
    templateName: row.template_name,
    isDefault: row.is_default,
    content: row.template_content,
    createUser: row.create_user || "admin",
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
    deleteFlag: row.delete_flag,
  };
}

function mapReportLog(row) {
  let detail = {};
  try {
    detail = row.operate_content ? JSON.parse(row.operate_content) : {};
  } catch {
    detail = {};
  }
  return {
    id: row.id,
    action: row.operate_type,
    reportType: detail.reportType || "",
    detail,
    operateTime: toIso(row.operate_time),
    operateUser: row.operate_user,
  };
}

export async function readDb() {
  const [recordRows, templateRows, workflows, reportLogRows, preferenceRows] = await Promise.all([
    AppModuleRecord.findAll({ where: { scope: "prd" }, order: [["module_key", "ASC"], ["id", "ASC"]] }),
    AppModuleTemplate.findAll({ where: { scope: "prd" }, order: [["module_key", "ASC"], ["id", "ASC"]] }),
    listWorkflowMap("prd"),
    ReportOperationLog.findAll({ order: [["operate_time", "DESC"]] }),
    ReportQueryPreference.findAll({ order: [["id", "ASC"]] }),
  ]);

  const records = {};
  const templates = {};
  for (const module of prdModules) {
    records[module.key] = [];
    templates[module.key] = [];
  }

  for (const row of recordRows) {
    const list = records[row.module_key] || [];
    list.push(mapRecord(row));
    records[row.module_key] = list;
  }

  for (const row of templateRows) {
    const list = templates[row.module_key] || [];
    list.push(mapTemplate(row));
    templates[row.module_key] = list;
  }

  const reportPreferences = {};
  for (const row of preferenceRows) {
    reportPreferences[`${row.user_id}::${row.report_type}`] = {
      reportType: row.report_type,
      filters: row.query_filters,
      updateTime: toIso(row.update_time),
    };
  }

  return {
    records,
    templates,
    workflows: Object.fromEntries(
      Object.entries(workflows).map(([moduleKey, approvalNodes]) => [
        moduleKey,
        { approvalNodes, enabled: approvalNodes.length ? 1 : 0 },
      ])
    ),
    reportLogs: reportLogRows.map(mapReportLog),
    reportPreferences,
  };
}

export async function writeDb(db) {
  return sequelize.transaction(async (transaction) => {
    await AppModuleRecord.destroy({
      where: {
        scope: "prd",
        module_key: Array.from(new Set(prdModules.map((item) => item.key).filter((key) => !DIRECT_MODULES.has(key)))),
      },
      transaction,
    });

    const rows = [];
    for (const module of prdModules) {
      if (DIRECT_MODULES.has(module.key)) continue;
      for (const item of db.records[module.key] || []) {
        rows.push({
          scope: "prd",
          module_key: module.key,
          record_code: item.code || "",
          record_name: item.name || "",
          status: item.status == null ? "1" : String(item.status),
          biz_status: item.bizStatus || "draft",
          record_data: item,
          create_time: item.createTime ? new Date(item.createTime) : new Date(),
          update_time: item.updateTime ? new Date(item.updateTime) : new Date(),
          delete_flag: item.deleteFlag === 1 ? 1 : 0,
        });
      }
    }

    if (rows.length) {
      await AppModuleRecord.bulkCreate(rows, { transaction });
    }
  });
}

export function nextId(items) {
  if (!Array.isArray(items) || items.length === 0) return 1;
  return Math.max(...items.map((it) => Number(it.id) || 0)) + 1;
}
