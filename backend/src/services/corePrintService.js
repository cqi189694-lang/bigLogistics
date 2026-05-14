import { HttpError } from "../utils/httpError.js";
import { businessModulePermissions } from "../config/businessPermissions.js";
import { masterDataModulePermissions } from "../config/masterDataPermissions.js";
import { reportPermissionGroups } from "../config/reportPermissions.js";
import { warehousePermissions, warehouseReadPermissionCodes } from "../config/warehousePermissions.js";
import { prdModules } from "../config/prdModules.js";
import {
  listCheckReports,
  listMonthlyRecords,
  listWarningRecords,
  printOrders as previewBusinessOrders,
} from "./businessService.js";
import {
  listRecords,
  listTemplates,
  previewReport,
} from "./prdService.js";
import { saveDirectReportLog } from "./prdDirectService.js";

const WAREHOUSE_PRINT_PERMISSION_MAP = {
  "warehouse-monthly-records": [
    warehousePermissions.monthlyView,
    warehousePermissions.monthlyManage,
    warehousePermissions.monthlyReverse,
  ],
  "warehouse-check-reports": [
    warehousePermissions.auditView,
    warehousePermissions.auditRun,
  ],
  "warehouse-warning-records": [
    warehousePermissions.warningView,
    warehousePermissions.warningHandle,
  ],
};

const BUSINESS_MODULE_ALIASES = {
  "purchase-orders": "purchase",
  requisitions: "requisition",
  "stock-in-orders": "stockIn",
  "stock-out-orders": "stockOut",
  "stock-check-orders": "stockCheck",
  "return-orders": "returnOrder",
  "loss-orders": "lossOrder",
  "overflow-orders": "overflowOrder",
};

const BUSINESS_MODULE_LABELS = {
  purchase: "采购订单",
  requisition: "科室请领",
  stockIn: "一级库入库",
  stockOut: "一级库出库",
  stockCheck: "一级库盘点",
  returnOrder: "一级库退货",
  lossOrder: "一级库报损",
  overflowOrder: "一级库报溢",
};

const SYSTEM_MODULE_PERMISSIONS = {
  users: ["sys:user:view", "sys:permission:assign"],
  organizations: ["sys:org:manage", "sys:permission:assign"],
  roles: ["sys:role:manage", "sys:permission:assign"],
  permissions: ["sys:permission:assign"],
};

const WAREHOUSE_PRINT_DEFINITIONS = [
  {
    key: "warehouse-monthly-records",
    aliases: ["warehouse-monthly", "monthly-records"],
    label: "库房月结记录",
    columns: [
      { key: "month", label: "月份" },
      { key: "warehouseCode", label: "库房" },
      { key: "actionLabel", label: "操作类型" },
      { key: "actor", label: "操作人" },
      { key: "operateTime", label: "操作时间" },
      { key: "statusLabel", label: "状态" },
      { key: "reportUrl", label: "报表文件" },
      { key: "remark", label: "操作说明" },
    ],
    loadRows: async () => {
      const rows = await listMonthlyRecords();
      return (rows || []).map((item) => ({
        ...item,
        actionLabel: warehouseActionLabel(item.action),
        statusLabel: warehouseMonthlyStatusLabel(item.status),
      }));
    },
  },
  {
    key: "warehouse-check-reports",
    aliases: ["warehouse-check", "check-reports"],
    label: "库房核查报告",
    columns: [
      { key: "checkTime", label: "核查时间" },
      { key: "warehouseCodeLabel", label: "库房" },
      { key: "resultLabel", label: "结果" },
      { key: "issueCount", label: "异常数" },
      { key: "suggestion", label: "处理建议" },
      { key: "issuesText", label: "异常明细" },
    ],
    loadRows: async () => {
      const rows = await listCheckReports();
      return (rows || []).map((item, index) => ({
        ...item,
        id: item.id || `check-${index + 1}`,
        warehouseCodeLabel: item.warehouseCode || "全部库房",
        resultLabel: item.result === "abnormal" ? "异常待处理" : "核查通过",
        issueCount: Array.isArray(item.issues) ? item.issues.length : 0,
        issuesText: buildCheckIssueText(item.issues),
      }));
    },
  },
  {
    key: "warehouse-warning-records",
    aliases: ["warehouse-warning", "warning-records"],
    label: "库存预警记录",
    columns: [
      { key: "materialCode", label: "物资编码" },
      { key: "warningTypeLabel", label: "预警类型" },
      { key: "currentQty", label: "当前库存" },
      { key: "warehouseCode", label: "库房" },
      { key: "statusLabel", label: "状态" },
      { key: "warningTime", label: "预警时间" },
      { key: "remark", label: "处理备注" },
    ],
    loadRows: async () => {
      const rows = await listWarningRecords({});
      return (rows || []).map((item) => ({
        ...item,
        warningTypeLabel: warehouseWarningTypeLabel(item.warningType),
        statusLabel: item.status === "handled" ? "已处理" : "待处理",
      }));
    },
  },
];

const WAREHOUSE_PRINT_ALIAS_MAP = new Map(
  WAREHOUSE_PRINT_DEFINITIONS.flatMap((item) => [[item.key, item], ...(item.aliases || []).map((alias) => [alias, item])])
);

const PRINT_PREVIEW_ROW_LIMIT = 8;

function nowISO() {
  return new Date().toISOString();
}

function normalizeText(value) {
  return String(value || "").trim();
}

function parseIdList(value) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => parseIdList(item));
  }

  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizePrintOptions(payload = {}) {
  return {
    orientation: ["portrait", "landscape"].includes(normalizeText(payload.orientation))
      ? normalizeText(payload.orientation)
      : "portrait",
    paperSize: ["A3", "A4", "A5"].includes(normalizeText(payload.paperSize))
      ? normalizeText(payload.paperSize)
      : "A4",
    margin: ["narrow", "normal", "wide"].includes(normalizeText(payload.margin))
      ? normalizeText(payload.margin)
      : "normal",
  };
}

function formatPreviewValue(key, value) {
  if (value === undefined || value === null || value === "") return "-";
  if (/flag$/i.test(String(key || ""))) {
    return Number(value) === 1 || value === true ? "是" : "否";
  }
  if (Array.isArray(value)) {
    return value.map((item) => formatPreviewValue(key, item)).join(", ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  if (/(time|date)$/i.test(String(key || ""))) {
    return String(value).replace("T", " ").replace("Z", "");
  }
  return String(value);
}

function humanizeKey(key) {
  return String(key || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase());
}

function parseRequestedColumns(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;

  try {
    const columns = JSON.parse(value);
    return Array.isArray(columns) ? columns : [];
  } catch {
    return [];
  }
}

function resolvePreviewColumns(rows = [], requestedColumns = []) {
  const normalizedRequestedColumns = parseRequestedColumns(requestedColumns)
    .filter((column) => column?.key && column.key !== "actions")
    .map((column) => ({ key: column.key, label: column.title || column.label || humanizeKey(column.key) }));

  if (normalizedRequestedColumns.length) {
    return normalizedRequestedColumns;
  }

  const sample = rows.find((item) => item && typeof item === "object") || {};
  const hiddenKeys = new Set(["deleteFlag", "raw", "password", "passwordHash", "actions"]);
  return Object.keys(sample)
    .filter((key) => !hiddenKeys.has(key))
    .slice(0, 6)
    .map((key) => ({ key, label: humanizeKey(key) }));
}

function selectRowsByIds(rows = [], ids = []) {
  if (!ids.length) return rows;
  const idSet = new Set(ids.map((item) => String(item)));
  return rows.filter((item, index) => idSet.has(String(item?.id ?? item?.code ?? index)));
}

function pickTemplate(templates = [], templateId, useSystemDefault = false) {
  if (useSystemDefault) return null;
  const normalizedTemplateId = normalizeText(templateId);
  return (
    templates.find((item) => String(item.id) === normalizedTemplateId || String(item.key) === normalizedTemplateId) ||
    templates.find((item) => Number(item.isDefault) === 1) ||
    templates[0] ||
    null
  );
}

function limitedPrintRows(rows = [], limit = PRINT_PREVIEW_ROW_LIMIT) {
  return Number.isFinite(limit) ? rows.slice(0, limit) : rows;
}

function templateFieldKey(block = {}) {
  const key = block.fieldKey || block.key || "";
  return String(key).startsWith("field:") ? String(key).slice(6) : String(key);
}

function normalizeGenericTemplateContent(content = {}) {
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
  const legacyBlocks = Array.isArray(content.blocks)
    ? content.blocks
    : Array.isArray(content.fields)
      ? content.fields
      : [];
  return {
    pageConfig,
    layout: {
      header: [],
      summary: [],
      table: legacyBlocks,
      footer: [],
    },
  };
}

function applyGenericTemplateColumns(columns = [], normalizedTemplate = {}) {
  const tableBlocks = Array.isArray(normalizedTemplate.layout?.table) ? normalizedTemplate.layout.table : [];
  if (!tableBlocks.length) return columns;

  const columnsByKey = new Map(columns.map((column) => [String(column.key), column]));
  const selectedColumns = tableBlocks
    .filter((block) => !block.hidden)
    .map((block) => {
      const column = columnsByKey.get(templateFieldKey(block));
      return column ? { ...column, label: block.label || column.label } : null;
    })
    .filter(Boolean);

  return selectedColumns.length ? selectedColumns : columns;
}

function buildGenericPreviewRows(rows = [], columns = [], limit = PRINT_PREVIEW_ROW_LIMIT) {
  const [primaryColumn, secondaryColumn, amountColumn] = columns;
  return limitedPrintRows(rows, limit).map((row, index) => ({
    key: row.id || row.code || `preview-${index + 1}`,
    primary:
      (primaryColumn?.key ? formatPreviewValue(primaryColumn.key, row?.[primaryColumn.key]) : null) ||
      row?.name ||
      row?.code ||
      `第 ${index + 1} 条`,
    secondary: [secondaryColumn, amountColumn]
      .filter(Boolean)
      .map((column) => `${column.label}: ${formatPreviewValue(column.key, row?.[column.key])}`)
      .join(" / ") || "-",
    amount: amountColumn?.key ? formatPreviewValue(amountColumn.key, row?.[amountColumn.key]) : "-",
  }));
}

function buildGenericPreviewTable(rows = [], columns = [], limit = PRINT_PREVIEW_ROW_LIMIT) {
  return {
    columns: columns.map((column) => column.label),
    rows: limitedPrintRows(rows, limit).map((row, index) => ({
      key: row.id || row.code || `table-${index + 1}`,
      cells: columns.map((column) => formatPreviewValue(column.key, row?.[column.key])),
    })),
  };
}

function buildGenericPrintDocument(preview, rows = [], columns = []) {
  return {
    title: preview.title.replace(/打印预览$/, "打印文档"),
    subtitle: `完整打印 ${rows.length} 条记录。`,
    templateName: preview.templateName,
    generatedAt: preview.generatedAt,
    paperSize: preview.paperSize,
    orientation: preview.orientation,
    margin: preview.margin,
    watermark: preview.watermark || "",
    fields: preview.fields,
    table: buildGenericPreviewTable(rows, columns, Number.POSITIVE_INFINITY),
    footer: preview.footer,
    summary: {
      ...(preview.summary || {}),
      totalRows: rows.length,
    },
  };
}

function buildGenericPreviewResult({
  moduleKey,
  moduleLabel,
  template,
  rows,
  columns,
  options,
  scopeLabel,
}) {
  const generatedAt = nowISO();
  const templateName = template?.templateName || template?.name || "系统默认模板";
  const normalizedTemplate = normalizeGenericTemplateContent(template?.content || {});
  const displayColumns = applyGenericTemplateColumns(columns, normalizedTemplate);
  const previewTitle = normalizedTemplate.pageConfig?.pageTitle || `${moduleLabel}打印预览`;
  const preview = {
    title: previewTitle,
    subtitle: "展示当前打印范围内数据的版式预览。",
    templateName,
    generatedAt,
    paperSize: options.paperSize,
    orientation: options.orientation,
    margin: options.margin,
    primaryLabel: displayColumns[0]?.label || "内容",
    amountLabel: displayColumns[2]?.label || displayColumns[1]?.label || "摘要",
    fields: [
      { label: "业务模块", value: moduleLabel },
      { label: "打印范围", value: scopeLabel },
      { label: "记录数", value: String(rows.length) },
    ],
    rows: buildGenericPreviewRows(rows, displayColumns),
    table: buildGenericPreviewTable(rows, displayColumns),
    footer: normalizedTemplate.pageConfig?.footerNote || "当前预览基于真实数据生成，可继续打印或返回调整参数。",
    watermark: normalizedTemplate.pageConfig?.watermark || "",
    summary: {
      totalRows: rows.length,
      generatedAt,
    },
  };

  return {
    moduleKey,
    action: "preview",
    template,
    templateId: template?.id ?? template?.key ?? null,
    templateName,
    orientation: options.orientation,
    paperSize: options.paperSize,
    margin: options.margin,
    rowCount: rows.length,
    printable: true,
    generatedAt,
    preview,
    printDocument: buildGenericPrintDocument(preview, rows, displayColumns),
  };
}

function warehouseActionLabel(value) {
  return {
    cancelPreClose: "取消预月结",
    preClose: "预月结",
    close: "正式月结",
    reverse: "反月结",
    seal: "暂封",
    unseal: "解除暂封",
  }[value] || value || "-";
}

function warehouseMonthlyStatusLabel(value) {
  return {
    success: "成功",
    failed: "失败",
    pending: "处理中",
  }[value] || value || "-";
}

function warehouseWarningTypeLabel(value) {
  return {
    low: "低库存",
    high: "超上限",
  }[value] || value || "-";
}

function buildCheckIssueText(issues = []) {
  if (!Array.isArray(issues) || !issues.length) return "未发现异常";
  return issues.map((issue) => `${issue.moduleKey || "-"} / ${issue.orderNo || "-"} / ${issue.status || "-"}`).join("；");
}

function resolveModuleContext(moduleKey) {
  const requestedModuleKey = normalizeText(moduleKey);
  if (!requestedModuleKey) {
    throw new HttpError(400, "moduleKey is required");
  }

  const businessModuleKey = BUSINESS_MODULE_ALIASES[requestedModuleKey] || requestedModuleKey;
  const businessPermission = businessModulePermissions[businessModuleKey];
  if (businessPermission) {
    return {
      kind: "business",
      moduleKey: businessModuleKey,
      requestedModuleKey,
      label: BUSINESS_MODULE_LABELS[businessModuleKey] || requestedModuleKey,
      permissionCodes: Object.values(businessPermission).filter(Boolean),
    };
  }

  if (requestedModuleKey === "report-center") {
    return {
      kind: "report-center",
      moduleKey: requestedModuleKey,
      requestedModuleKey,
      label: prdModules.find((item) => item.key === requestedModuleKey)?.name || "报表中心",
      permissionCodes: reportPermissionGroups.print,
    };
  }

  const warehousePrint = WAREHOUSE_PRINT_ALIAS_MAP.get(requestedModuleKey);
  if (warehousePrint) {
    return {
      kind: "warehouse-print",
      moduleKey: warehousePrint.key,
      requestedModuleKey,
      label: warehousePrint.label,
      permissionCodes: WAREHOUSE_PRINT_PERMISSION_MAP[warehousePrint.key] || warehouseReadPermissionCodes,
      definition: warehousePrint,
    };
  }

  const prdModule = prdModules.find((item) => item.key === requestedModuleKey);
  if (prdModule) {
    const masterPermission = masterDataModulePermissions[requestedModuleKey];
    const permissionCodes =
      (masterPermission && [masterPermission.view, masterPermission.manage].filter(Boolean)) ||
      SYSTEM_MODULE_PERMISSIONS[requestedModuleKey] ||
      (requestedModuleKey === "purchase-orders" ? ["sys:biz:purchase:view", "sys:biz:purchase:manage"] : null);

    if (!permissionCodes) {
      throw new HttpError(400, `Module ${requestedModuleKey} does not support unified print preview yet`);
    }

    return {
      kind: "prd-module",
      moduleKey: requestedModuleKey,
      requestedModuleKey,
      label: prdModule.name,
      permissionCodes,
    };
  }

  throw new HttpError(404, `Unsupported print module: ${requestedModuleKey}`);
}

function assertUserCanPrint(currentUser, context) {
  if (!currentUser) {
    throw new HttpError(401, "Authentication required");
  }

  const isSuperAdmin = Array.isArray(currentUser.roles) && currentUser.roles.some((role) => Number(role.id) === 1);
  if (isSuperAdmin) return;

  const permissionCodes = context.permissionCodes || [];
  const currentPermissionCodes = Array.isArray(currentUser.permissionCodes) ? currentUser.permissionCodes : [];
  if (permissionCodes.some((code) => currentPermissionCodes.includes(code))) {
    return;
  }

  throw new HttpError(403, `No permission to print module ${context.requestedModuleKey}`);
}

async function buildBusinessPreview(context, payload = {}) {
  const ids = parseIdList(payload.ids);
  const requestedScope = normalizeText(payload.scope);
  const normalizedRequestedScope = ["all", "currentPage", "selected"].includes(requestedScope)
    ? requestedScope
    : "";
  const inferredScope = ids.length === 1 ? "selected" : ids.length > 1 ? "currentPage" : "all";
  const scope = normalizedRequestedScope === "selected" && ids.length > 1
    ? "currentPage"
    : normalizedRequestedScope || inferredScope;
  const businessPayload = {
    ...payload,
    action: "preview",
    scope,
  };

  if (scope === "selected" && ids.length === 1) {
    businessPayload.orderId = ids[0];
  } else if (ids.length) {
    businessPayload.orderIds = ids.map((item) => Number(item)).filter((item) => Number.isFinite(item));
  }

  const result = await previewBusinessOrders(context.moduleKey, businessPayload);
  return {
    ...result,
    moduleKey: context.moduleKey,
    template: {
      id: result.templateKey,
      key: result.templateKey,
      templateName: result.templateName,
      name: result.templateName,
    },
  };
}

async function buildReportCenterPreview(payload = {}) {
  const result = await previewReport(payload);
  return {
    ...result,
    moduleKey: "report-center",
    templateId: result.template?.id ?? null,
    templateName: result.template?.templateName || "系统默认模板",
    printable: true,
    generatedAt: result.printedAt,
    rowCount: result.preview?.summary?.totalRows ?? result.preview?.rows?.length ?? 0,
    orientation: result.preview?.orientation || "portrait",
    paperSize: result.preview?.paperSize || "A4",
    margin: result.preview?.margin || "normal",
  };
}

async function buildPrdModulePreview(context, payload = {}) {
  const ids = parseIdList(payload.ids);
  const [recordsResult, templates] = await Promise.all([
    listRecords(context.moduleKey, {
      ...(payload.query || {}),
      page: 1,
      pageSize: Number(payload.pageSize || 100000),
    }),
    listTemplates(context.moduleKey),
  ]);
  const rows = selectRowsByIds(Array.isArray(recordsResult?.data) ? recordsResult.data : [], ids);
  const template = pickTemplate(templates, payload.templateId, Boolean(payload.useSystemDefault));
  const options = normalizePrintOptions(payload);
  const columns = resolvePreviewColumns(rows, payload.columns);

  return buildGenericPreviewResult({
    moduleKey: context.moduleKey,
    moduleLabel: context.label,
    template,
    rows,
    columns,
    options,
    scopeLabel: ids.length ? "已选记录" : "当前查询结果",
  });
}

async function buildWarehousePrintPreview(context, payload = {}) {
  const ids = parseIdList(payload.ids);
  const rows = selectRowsByIds(await context.definition.loadRows(), ids);
  const options = normalizePrintOptions(payload);
  const template = {
    id: null,
    key: `${context.moduleKey}-default`,
    templateName: `${context.label}默认模板`,
    name: `${context.label}默认模板`,
    isDefault: 1,
  };

  return buildGenericPreviewResult({
    moduleKey: context.moduleKey,
    moduleLabel: context.label,
    template,
    rows,
    columns: context.definition.columns,
    options,
    scopeLabel: ids.length ? "已选记录" : "当前结果",
  });
}

function buildPrintLogDetail(context, payload = {}, currentUser = null, requestMeta = {}) {
  const ids = parseIdList(payload.ids);
  return {
    moduleKey: context.moduleKey,
    requestedModuleKey: context.requestedModuleKey,
    moduleLabel: context.label,
    ids,
    templateId: payload.templateId ?? null,
    templateKey: payload.templateKey ?? null,
    reportType: payload.reportType || context.moduleKey,
    rowCount: Number(payload.rowCount || 0),
    scope: payload.scope || (ids.length ? "selected" : "all"),
    orientation: payload.orientation || "portrait",
    paperSize: payload.paperSize || "A4",
    margin: payload.margin || "normal",
    copies: Number(payload.copies || 1),
    printerName: normalizeText(payload.printerName),
    operator: currentUser?.username || currentUser?.realName || "system",
    ipAddress: requestMeta.ipAddress || "127.0.0.1",
    userAgent: requestMeta.userAgent || "",
    remark: normalizeText(payload.remark) || "physical print confirmed",
  };
}

export async function previewPrint(payload = {}, currentUser = null) {
  const context = resolveModuleContext(payload.moduleKey);
  assertUserCanPrint(currentUser, context);

  if (context.kind === "business") {
    return buildBusinessPreview(context, payload);
  }
  if (context.kind === "report-center") {
    return buildReportCenterPreview(payload);
  }
  if (context.kind === "warehouse-print") {
    return buildWarehousePrintPreview(context, payload);
  }
  return buildPrdModulePreview(context, payload);
}

export async function recordPrintLog(payload = {}, currentUser = null, requestMeta = {}) {
  const context = resolveModuleContext(payload.moduleKey);
  assertUserCanPrint(currentUser, context);

  const detail = buildPrintLogDetail(context, payload, currentUser, requestMeta);
  await saveDirectReportLog("print", detail.reportType, detail);

  return {
    accepted: true,
    loggedAt: nowISO(),
    moduleKey: context.moduleKey,
  };
}
