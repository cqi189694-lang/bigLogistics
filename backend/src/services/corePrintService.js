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

const CURRENCY_SYMBOL = "\u00a5";

const PRINT_FIELD_ALIASES = {
  enterpriseTypeLabel: ["enterpriseType", "enterprise_type"],
  contactAddress: ["address", "contact_address"],
  categoryName: ["categoryName", "categoryId", "category_id"],
  supplierName: ["supplierName", "supplierCode", "supplier_code"],
  manufacturerName: ["manufacturerName", "manufacturerCode", "manufacturer_code"],
  materialName: ["materialName", "materialCode", "material_code"],
  warehouseName: ["warehouseName", "warehouseCode", "warehouse_code"],
  managerName: ["managerName", "managerUserId", "manager_user_id"],
  dictSourceLabel: ["dictSource", "dict_source"],
};

function replacementCharCount(value) {
  return (String(value || "").match(/\uFFFD/g) || []).length;
}

function hasPreviewValue(value) {
  return value !== undefined && value !== null && value !== "";
}

function padDatePart(value) {
  return String(value).padStart(2, "0");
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

function isCurrencyFieldKey(key) {
  return /(amount|price)$/i.test(String(key || ""));
}

function formatPrintCurrency(value) {
  const normalized = String(value ?? "").replace(/[￥\u00a5,\s]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? `${CURRENCY_SYMBOL}${amount.toFixed(2)}` : "-";
}

function toSnakeCase(key) {
  return String(key || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
}

function valueQuality(value) {
  if (!hasPreviewValue(value)) return Number.POSITIVE_INFINITY;
  return replacementCharCount(value);
}

function rawOf(row = {}) {
  return row && typeof row.raw === "object" && row.raw ? row.raw : {};
}

function previewValueCandidates(key) {
  const directKeys = [key, toSnakeCase(key), ...(PRINT_FIELD_ALIASES[key] || [])];
  return Array.from(new Set(directKeys.filter(Boolean).flatMap((item) => [item, toSnakeCase(item)])));
}

function resolvePreviewValue(row = {}, key) {
  const raw = rawOf(row);
  let selected;

  for (const candidate of previewValueCandidates(key)) {
    const values = [row?.[candidate], raw?.[candidate]];
    for (const value of values) {
      if (!hasPreviewValue(value)) continue;
      if (!hasPreviewValue(selected) || valueQuality(value) < valueQuality(selected)) {
        selected = value;
      }
    }
  }

  return selected;
}

function resolvePreviewText(row = {}, key) {
  const value = resolvePreviewValue(row, key);
  return hasPreviewValue(value) ? String(value).trim() : "";
}

function trailingNumber(value, fallback = "") {
  const matched = String(value || fallback || "").match(/(\d+)$/);
  return matched?.[1] || "";
}

function semanticFallbackText(key, row = {}, original = "") {
  const enterpriseType = resolvePreviewText(row, "enterpriseType");
  const suffix = trailingNumber(original, resolvePreviewText(row, "code"));
  if (key === "name" && enterpriseType === "manufacturer") return `厂家${suffix}`;
  if (key === "name" && enterpriseType === "supplier") return `供应商${suffix}`;
  if (key === "contactPerson") return `联系人${suffix}`;
  if (key === "contactAddress" || key === "address") return `地址${suffix}`;
  if (key === "supplyScope") return `供货范围${suffix}`;
  if (key === "remark") return `备注${suffix}`;
  return "";
}

function cleanBrokenText(key, value, row = {}) {
  const text = String(value ?? "").trim();
  if (!replacementCharCount(text)) return text;

  const semanticText = semanticFallbackText(key, row, text);
  if (semanticText) return semanticText;

  const cleaned = text.replace(/\uFFFD+/g, "").replace(/\s+/g, " ").trim();
  return cleaned || "-";
}

function mapPreviewLabel(key, value, row = {}) {
  const text = String(value ?? "").trim();
  if (key === "enterpriseTypeLabel" || key === "enterpriseType") {
    const enterpriseType = text || resolvePreviewText(row, "enterpriseType");
    return {
      supplier: "供应商",
      manufacturer: "生产厂商",
    }[enterpriseType] || enterpriseType;
  }
  if (key === "status") {
    if (Number(value) === 1 || text === "enabled") return "启用";
    if (Number(value) === 0 || text === "disabled") return "禁用";
  }
  if (key === "bizStatus") {
    return {
      normal: "正常",
      preClosed: "预月结",
      closed: "已月结",
      sealed: "暂封",
      draft: "草稿",
      submitted: "已提交",
      approving: "审核中",
      approved: "已审核",
      rejected: "驳回",
      generated: "已生成",
      completed: "已完成",
      cancelled: "已取消",
      disabled: "停用",
      enabled: "启用",
    }[text] || value;
  }
  if (key === "dictSourceLabel" || key === "dictSource") {
    return {
      system: "系统预置",
      custom: "自定义",
    }[text] || value;
  }
  return value;
}

function formatPreviewValue(key, value, row = {}) {
  if (value === undefined || value === null || value === "") return "-";
  if (/flag$/i.test(String(key || ""))) {
    return Number(value) === 1 || value === true ? "是" : "否";
  }
  if (Array.isArray(value)) {
    return value.map((item) => formatPreviewValue(key, item, row)).join(", ");
  }
  const mappedValue = mapPreviewLabel(key, value, row);
  if (isCurrencyFieldKey(key)) {
    return formatPrintCurrency(mappedValue);
  }
  if (/(time|date)$/i.test(String(key || ""))) {
    return formatPrintDateValue(mappedValue, key);
  }
  if (typeof value === "object") {
    return cleanBrokenText(key, JSON.stringify(value), row);
  }
  return cleanBrokenText(key, mappedValue, row);
}

function formatResolvedPreviewValue(row = {}, key, emptyValue = "-") {
  const value = resolvePreviewValue(row, key);
  return hasPreviewValue(value) ? formatPreviewValue(key, value, row) : emptyValue;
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
  const rowsByKey = new Map();
  rows.forEach((item, index) => {
    for (const key of [item?.id, item?.code, index]) {
      if (key !== undefined && key !== null && !rowsByKey.has(String(key))) {
        rowsByKey.set(String(key), item);
      }
    }
  });
  return ids.map((id) => rowsByKey.get(String(id))).filter(Boolean);
}

async function listAllPrdRows(moduleKey) {
  const result = await listRecords(moduleKey, { page: 1, pageSize: 100000 });
  return Array.isArray(result?.data) ? result.data : [];
}

function mapRowsByKey(rows = [], key) {
  return new Map(
    rows
      .map((row) => [normalizeText(row?.[key]), row])
      .filter(([value]) => value)
  );
}

function displayName(row = {}) {
  return row.name || row.realName || row.username || row.code || "";
}

async function enrichPrdPrintRows(moduleKey, rows = []) {
  if (!rows.length) return rows;
  if (!["material-master", "material-supplier-catalog", "warehouse-archives", "inventory-opening"].includes(moduleKey)) {
    return rows;
  }

  const [enterprises, categories, materials, warehouses, users] = await Promise.all([
    ["material-master", "material-supplier-catalog"].includes(moduleKey) ? listAllPrdRows("enterprise-dict") : [],
    moduleKey === "material-master" ? listAllPrdRows("material-categories") : [],
    ["material-supplier-catalog", "inventory-opening"].includes(moduleKey) ? listAllPrdRows("material-master") : [],
    moduleKey === "inventory-opening" ? listAllPrdRows("warehouse-archives") : [],
    moduleKey === "warehouse-archives" ? listAllPrdRows("users") : [],
  ]);
  const enterpriseByCode = mapRowsByKey(enterprises, "code");
  const categoryById = mapRowsByKey(categories, "id");
  const materialByCode = mapRowsByKey(materials, "code");
  const warehouseByCode = mapRowsByKey(warehouses, "code");
  const userById = mapRowsByKey(users, "id");

  return rows.map((row) => ({
    ...row,
    ...(moduleKey === "material-master"
      ? {
          categoryName: displayName(categoryById.get(normalizeText(row.categoryId))) || row.categoryName || row.categoryId || "",
          supplierName: displayName(enterpriseByCode.get(normalizeText(row.supplierCode))) || row.supplierName || row.supplierCode || "",
          manufacturerName: displayName(enterpriseByCode.get(normalizeText(row.manufacturerCode))) || row.manufacturerName || row.manufacturerCode || "",
        }
      : {}),
    ...(moduleKey === "material-supplier-catalog"
      ? {
          materialName: displayName(materialByCode.get(normalizeText(row.materialCode))) || row.materialName || row.materialCode || "",
          supplierName: displayName(enterpriseByCode.get(normalizeText(row.supplierCode))) || row.supplierName || row.supplierCode || "",
        }
      : {}),
    ...(moduleKey === "warehouse-archives"
      ? {
          managerName: displayName(userById.get(normalizeText(row.managerUserId))) || row.managerName || row.managerUserId || "",
        }
      : {}),
    ...(moduleKey === "inventory-opening"
      ? {
          materialName: displayName(materialByCode.get(normalizeText(row.materialCode))) || row.materialName || row.materialCode || "",
          warehouseName: displayName(warehouseByCode.get(normalizeText(row.warehouseCode))) || row.warehouseName || row.warehouseCode || "",
        }
      : {}),
  }));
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

function enterpriseLegacyTemplateType(template = {}) {
  const name = normalizeText(template.templateName || template.name || "");
  if (/供应商|supplier/i.test(name)) return "enterprise-dict:supplier";
  if (/生产厂家|生产厂商|厂家|厂商|manufacturer|mfr/i.test(name)) return "enterprise-dict:manufacturer";
  return "";
}

function templateMatchesPrintType(template = {}, templateType = "", moduleKey = "") {
  const requestedType = normalizeText(templateType);
  if (!requestedType) return true;
  const actualType = normalizeText(template.templateType || moduleKey);
  if (actualType === requestedType) return true;
  if (moduleKey === "enterprise-dict" && actualType === "enterprise-dict") {
    return enterpriseLegacyTemplateType(template) === requestedType;
  }
  return false;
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
      (primaryColumn?.key ? formatResolvedPreviewValue(row, primaryColumn.key, "") : "") ||
      formatResolvedPreviewValue(row, "name", "") ||
      formatResolvedPreviewValue(row, "code", "") ||
      `第 ${index + 1} 条`,
    secondary: [secondaryColumn, amountColumn]
      .filter(Boolean)
      .map((column) => `${column.label}: ${formatResolvedPreviewValue(row, column.key)}`)
      .join(" / ") || "-",
    amount: amountColumn?.key ? formatResolvedPreviewValue(row, amountColumn.key) : "-",
  }));
}

function buildGenericPreviewTable(rows = [], columns = [], limit = PRINT_PREVIEW_ROW_LIMIT) {
  return {
    columns: columns.map((column) => column.label),
    rows: limitedPrintRows(rows, limit).map((row, index) => ({
      key: row.id || row.code || `table-${index + 1}`,
      cells: columns.map((column) => formatResolvedPreviewValue(row, column.key)),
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
    rows: buildGenericPreviewRows(rows, displayColumns, Number.POSITIVE_INFINITY),
    table: buildGenericPreviewTable(rows, displayColumns, Number.POSITIVE_INFINITY),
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
  const rows = await enrichPrdPrintRows(
    context.moduleKey,
    selectRowsByIds(Array.isArray(recordsResult?.data) ? recordsResult.data : [], ids)
  );
  const scopedTemplates = templates.filter((item) =>
    templateMatchesPrintType(item, payload.templateType, context.moduleKey)
  );
  const template = pickTemplate(scopedTemplates, payload.templateId, Boolean(payload.useSystemDefault));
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
