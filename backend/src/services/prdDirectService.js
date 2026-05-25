import { Op } from "sequelize";
import models from "../models/index.js";
import {
  createOrganizationService,
  createPermissionService,
  createRoleService,
  createUserService,
  deleteOrganizationService,
  deletePermissionService,
  deleteRoleService,
  deleteUserService,
  getUserService,
  listOrganizationsService,
  listPermissionsService,
  listRolesService,
  listUsersService,
  resetPasswordService,
  setUserStatusService,
  updateOrganizationService,
  updatePermissionService,
  updateRoleService,
  updateUserService,
} from "./adminService.js";
import { HttpError } from "../utils/httpError.js";
import {
  createGenericTemplate,
  listGenericTemplates,
  updateGenericTemplate,
} from "./genericTemplateService.js";

const {
  EnterpriseArchive,
  MaterialCategory,
  MaterialArchive,
  MaterialSupplierCatalog,
  FirstWarehouseArchive,
  BaseDictionary,
  InventoryOpening,
  AccountingPeriod,
  DocumentNumberRule,
  ProcurementOrder,
  DepartmentMaterialApply,
  FirstWarehouseInbound,
  FirstWarehouseOutbound,
  FirstWarehouseCheckMain,
  FirstWarehouseReturnMain,
  FirstWarehouseLossMain,
  FirstWarehouseOverplusMain,
  StockWarningRecord,
  ProcurementPrintTemplate,
  DepartmentApplyPrintTemplate,
  FirstWarehouseInboundPrintTemplate,
  FirstWarehouseOutboundPrintTemplate,
  FirstWarehouseCheckPrintTemplate,
  FirstWarehouseReturnPrintTemplate,
  FirstWarehouseLossPrintTemplate,
  FirstWarehouseOverplusPrintTemplate,
  ReportPrintTemplate,
  ReportOperationLog,
  ReportQueryPreference,
  SysUser,
} = models;

function now() {
  return new Date();
}

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function pickDefined(source, mappings) {
  const result = {};
  for (const [from, to, transform] of mappings) {
    if (source[from] !== undefined) {
      result[to] = transform ? transform(source[from]) : source[from];
    }
  }
  return result;
}

const directSpecs = {
  "enterprise-dict": {
    model: EnterpriseArchive,
    codeField: "enterprise_code",
    nameField: "enterprise_name",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["code", "enterprise_code"],
      ["name", "enterprise_name"],
      ["enterpriseType", "enterprise_type"],
      ["orgCode", "org_code"],
      ["legalPerson", "legal_person"],
      ["taxCode", "tax_code"],
      ["contactPerson", "contact_person"],
      ["contactPhone", "contact_phone"],
      ["contactAddress", "contact_address"],
      ["address", "address"],
      ["bankInfo", "bank_info"],
      ["supplyScope", "supply_scope"],
      ["remark", "remark"],
    ],
  },
  "material-categories": {
    model: MaterialCategory,
    codeField: "category_code",
    nameField: "category_name",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["code", "category_code"],
      ["name", "category_name"],
      ["parentId", "parent_id", normalizeNullableNumber],
      ["categoryLevel", "category_level", Number],
      ["remark", "remark"],
    ],
  },
  "material-master": {
    model: MaterialArchive,
    codeField: "material_code",
    nameField: "material_name",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["code", "material_code"],
      ["name", "material_name"],
      ["specification", "specification"],
      ["unit", "unit"],
      ["packageUnit", "package_unit"],
      ["packageDescription", "package_description"],
      ["brand", "brand"],
      ["categoryId", "category_id", Number],
      ["referencePrice", "reference_price", normalizeNullableNumber],
      ["manufacturerCode", "manufacturer_code"],
      ["supplierCode", "supplier_code"],
      ["remark", "remark"],
    ],
  },
  "material-supplier-catalog": {
    model: MaterialSupplierCatalog,
    codeField: "material_code",
    nameField: "supplier_code",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["materialCode", "material_code"],
      ["supplierCode", "supplier_code"],
      ["supplyMode", "supply_mode"],
      ["remark", "remark"],
    ],
  },
  "warehouse-archives": {
    model: FirstWarehouseArchive,
    codeField: "warehouse_code",
    nameField: "warehouse_name",
    statusField: "status",
    bizStatusField: "warehouse_status",
    mappings: [
      ["code", "warehouse_code"],
      ["name", "warehouse_name"],
      ["warehouseLevel", "warehouse_level"],
      ["monthlySettleMode", "monthly_settle_mode"],
      ["inboundMode", "inbound_mode"],
      ["managerUserId", "manager_user_id", normalizeNullableNumber],
      ["receiveConfirmFlag", "receive_confirm_flag", normalizeFlag],
      ["monthlyAuthFlag", "monthly_auth_flag", normalizeFlag],
      ["unfinishedRestrictFlag", "unfinished_restrict_flag", normalizeFlag],
      ["userPermissionFlag", "user_permission_flag", normalizeFlag],
      ["bizStatus", "warehouse_status"],
      ["remark", "remark"],
    ],
  },
  "base-dictionaries": {
    model: BaseDictionary,
    codeField: "dict_code",
    nameField: "dict_name",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["code", "dict_code"],
      ["name", "dict_name"],
      ["dictType", "dict_type"],
      ["dictSource", "dict_source"],
      ["remark", "remark"],
    ],
  },
  "inventory-opening": {
    model: InventoryOpening,
    codeField: "material_code",
    nameField: "warehouse_code",
    statusField: null,
    bizStatusField: "audit_status",
    mappings: [
      ["materialCode", "material_code"],
      ["warehouseCode", "warehouse_code"],
      ["openingQty", "opening_qty", Number],
      ["unit", "unit"],
      ["bizStatus", "audit_status"],
      ["remark", "remark"],
    ],
  },
  "accounting-periods": {
    model: AccountingPeriod,
    codeField: "period_code",
    nameField: "period_code",
    statusField: "status",
    bizStatusField: "period_type",
    mappings: [
      ["code", "period_code"],
      ["startDate", "start_date"],
      ["endDate", "end_date"],
      ["bizStatus", "period_type"],
      ["remark", "remark"],
    ],
  },
  "document-number-rules": {
    model: DocumentNumberRule,
    codeField: "bill_type",
    nameField: "rule_name",
    statusField: "status",
    bizStatusField: null,
    mappings: [
      ["code", "bill_type"],
      ["name", "rule_name"],
      ["prefix", "prefix"],
      ["suffix", "suffix"],
      ["serialLength", "serial_length", Number],
      ["startSerialNo", "start_serial_no", Number],
      ["currentSerialNo", "current_serial_no", Number],
    ],
  },
  "purchase-orders": {
    model: ProcurementOrder,
    codeField: "order_no",
    nameField: "order_no",
    statusField: null,
    bizStatusField: "order_status",
    mappings: [
      ["code", "order_no"],
      ["purchaseMode", "purchase_mode"],
      ["purchaseDept", "purchase_dept"],
      ["purchaseUser", "purchase_user"],
      ["supplierCode", "supplier_code"],
      ["contactInfo", "contact_info"],
      ["arrivalDeadline", "arrival_deadline"],
      ["totalAmount", "total_amount", Number],
      ["bizStatus", "order_status"],
      ["relatedApplyNo", "related_apply_no"],
      ["remark", "remark"],
    ],
  },
  requisitions: {
    model: DepartmentMaterialApply,
    codeField: "apply_no",
    nameField: "apply_no",
    statusField: null,
    bizStatusField: "apply_status",
    mappings: [
      ["code", "apply_no"],
      ["applyMode", "apply_mode"],
      ["applyType", "apply_type"],
      ["deptCode", "dept_code"],
      ["parentWarehouseCode", "parent_warehouse_code"],
      ["applyUser", "apply_user"],
      ["applyTime", "apply_time"],
      ["bizStatus", "apply_status"],
      ["totalQuantity", "total_quantity", Number],
      ["relatedHistoryNo", "related_history_no"],
      ["remark", "remark"],
    ],
  },
  "stock-in-orders": {
    model: FirstWarehouseInbound,
    codeField: "inbound_no",
    nameField: "inbound_no",
    statusField: null,
    bizStatusField: "inbound_status",
    mappings: [
      ["code", "inbound_no"],
      ["inboundMode", "inbound_mode"],
      ["purchaseDept", "purchase_dept"],
      ["storekeeper", "storekeeper"],
      ["purchaser", "purchaser"],
      ["supplierCode", "supplier_code"],
      ["receiver", "receiver"],
      ["deliveryNo", "delivery_no"],
      ["inboundTime", "inbound_time"],
      ["bizStatus", "inbound_status"],
      ["totalQuantity", "total_quantity", Number],
      ["totalAmount", "total_amount", Number],
      ["relatedPurchaseNo", "related_purchase_no"],
      ["remark", "remark"],
    ],
  },
  "stock-out-orders": {
    model: FirstWarehouseOutbound,
    codeField: "outbound_no",
    nameField: "outbound_no",
    statusField: null,
    bizStatusField: "outbound_status",
    mappings: [
      ["code", "outbound_no"],
      ["outboundMode", "outbound_mode"],
      ["outboundType", "outbound_type"],
      ["useDept", "use_dept"],
      ["useUser", "use_user"],
      ["warehouseCode", "warehouse_code"],
      ["outboundTime", "outbound_time"],
      ["bizStatus", "outbound_status"],
      ["totalQuantity", "total_quantity", Number],
      ["totalAmount", "total_amount", Number],
      ["relatedApplyNo", "related_apply_no"],
      ["relatedInboundNo", "related_inbound_no"],
      ["remark", "remark"],
    ],
  },
  "stock-check-orders": {
    model: FirstWarehouseCheckMain,
    codeField: "check_no",
    nameField: "check_no",
    statusField: null,
    bizStatusField: "check_status",
    mappings: [
      ["code", "check_no"],
      ["warehouseCode", "warehouse_code"],
      ["checkDate", "check_date"],
      ["checker", "checker"],
      ["bizStatus", "check_status"],
      ["materialTotalCount", "material_total_count", Number],
      ["differenceTotalAmount", "difference_total_amount", Number],
      ["remark", "remark"],
    ],
  },
  "return-orders": {
    model: FirstWarehouseReturnMain,
    codeField: "return_no",
    nameField: "return_no",
    statusField: null,
    bizStatusField: "return_status",
    mappings: [
      ["code", "return_no"],
      ["supplierCode", "supplier_code"],
      ["deptCode", "dept_code"],
      ["warehouseCode", "warehouse_code"],
      ["returnPerson", "return_person"],
      ["returnDate", "return_date"],
      ["bizStatus", "return_status"],
      ["totalQuantity", "total_quantity", Number],
      ["totalAmount", "total_amount", Number],
      ["remark", "remark"],
    ],
  },
  "loss-orders": {
    model: FirstWarehouseLossMain,
    codeField: "loss_no",
    nameField: "loss_no",
    statusField: null,
    bizStatusField: "loss_status",
    mappings: [
      ["code", "loss_no"],
      ["warehouseCode", "warehouse_code"],
      ["lossDate", "loss_date"],
      ["lossPerson", "loss_person"],
      ["lossReason", "loss_reason"],
      ["bizStatus", "loss_status"],
      ["totalQuantity", "total_quantity", Number],
      ["totalAmount", "total_amount", Number],
      ["remark", "remark"],
    ],
  },
  "overflow-orders": {
    model: FirstWarehouseOverplusMain,
    codeField: "overflow_no",
    nameField: "overflow_no",
    statusField: null,
    bizStatusField: "overflow_status",
    mappings: [
      ["code", "overflow_no"],
      ["warehouseCode", "warehouse_code"],
      ["overflowDate", "overflow_date"],
      ["overflowPerson", "overflow_person"],
      ["overflowReason", "overflow_reason"],
      ["bizStatus", "overflow_status"],
      ["totalQuantity", "total_quantity", Number],
      ["totalAmount", "total_amount", Number],
      ["remark", "remark"],
    ],
  },
  "stock-warning-records": {
    model: StockWarningRecord,
    codeField: "material_code",
    nameField: "warehouse_code",
    statusField: null,
    bizStatusField: "warning_status",
    mappings: [
      ["configId", "config_id", Number],
      ["materialCode", "material_code"],
      ["warehouseCode", "warehouse_code"],
      ["warningType", "warning_type"],
      ["currentStockQty", "current_stock_qty", Number],
      ["warningTime", "warning_time"],
      ["bizStatus", "warning_status"],
      ["handleUser", "handle_user"],
      ["handleTime", "handle_time"],
      ["handleRemark", "handle_remark"],
    ],
  },
};

const templateSpecs = {
  "purchase-orders": ProcurementPrintTemplate,
  requisitions: DepartmentApplyPrintTemplate,
  "stock-in-orders": FirstWarehouseInboundPrintTemplate,
  "stock-out-orders": FirstWarehouseOutboundPrintTemplate,
  "stock-check-orders": FirstWarehouseCheckPrintTemplate,
  "return-orders": FirstWarehouseReturnPrintTemplate,
  "loss-orders": FirstWarehouseLossPrintTemplate,
  "overflow-orders": FirstWarehouseOverplusPrintTemplate,
  "report-center": ReportPrintTemplate,
};

const warehouseLevelValues = new Set(["一级", "二级", "三级"]);
const monthlySettleModeValues = new Set(["按月月结", "按季度月结", "按年度月结"]);
const inboundModeValues = new Set(["手工入库", "自动入库", "批量入库"]);
const dictionaryTypeValues = new Set([
  "计量单位",
  "业务单据类型",
  "地区字典",
  "付款方式",
  "请领类型",
  "入库方式",
  "企业类型",
  "中标方式",
]);
const dictionarySourceValues = new Set(["system", "custom"]);
const accountingPeriodTypeValues = new Set(["月度", "季度"]);
const inventoryAuditStatusValues = new Set(["待审核", "已审核"]);
const documentBillTypeValues = new Set(["采购单", "请领单", "入库单", "出库单", "盘点单", "退货单", "报损单", "报溢单"]);
const documentNumberPartPattern = /^[\x21-\x7E]*$/;

function buildLikeWhere(keyword, columns) {
  if (!keyword) return {};
  return {
    [Op.or]: columns.map((column) => ({
      [column]: { [Op.like]: `%${keyword}%` },
    })),
  };
}

function normalizeNullableText(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function ensureMaxLength(value, max, label) {
  if (normalizeNullableText(value).length > max) {
    throw new HttpError(400, `${label}不能超过 ${max} 个字符`);
  }
}

function normalizeNullableNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const normalized = Number(value);
  return Number.isNaN(normalized) ? null : normalized;
}

function hasOwnValue(source, key) {
  return Object.prototype.hasOwnProperty.call(source || {}, key);
}

function decimalPlaces(value) {
  const text = normalizeNullableText(value);
  if (!text.includes(".")) return 0;
  return text.split(".")[1].replace(/0+$/, "").length;
}

function normalizeFlag(value) {
  if (value === true) return 1;
  if (value === false || value === undefined || value === null || value === "") return 0;
  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "y", "on", "是"].includes(normalized)) return 1;
  return 0;
}

function normalizeNullableDate(value) {
  const text = normalizeNullableText(value);
  if (!text) return "";
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function ensureAllowedValue(value, allowedValues, label) {
  const normalized = normalizeNullableText(value);
  if (!normalized) return;
  if (!allowedValues.has(normalized)) {
    throw new HttpError(400, `${label}不在允许范围内`);
  }
}

function ensureDocumentNumberPart(value, label) {
  const normalized = normalizeNullableText(value);
  ensureMaxLength(normalized, 10, label);
  if (normalized && !documentNumberPartPattern.test(normalized)) {
    throw new HttpError(400, `${label}仅支持字母、数字和英文符号`);
  }
  return normalized;
}

function inferAccountingPeriodType(row = {}) {
  const rawType = normalizeNullableText(row.period_type ?? row.bizStatus);
  if (accountingPeriodTypeValues.has(rawType)) return rawType;
  const code = normalizeNullableText(row.period_code ?? row.code);
  if (/^\d{4}Q[1-4]$/i.test(code)) return "季度";
  return "月度";
}

function buildExactWhere(spec, query = {}) {
  const where = {};
  const queryKeys = new Set(["page", "pageSize", "keyword", "status"]);
  const mappings = new Map(spec.mappings.map(([from, to, transform]) => [from, { to, transform }]));

  Object.entries(query).forEach(([key, rawValue]) => {
    if (queryKeys.has(key)) return;
    if (rawValue === undefined || rawValue === null || rawValue === "") return;
    const mapping = mappings.get(key);
    if (!mapping) return;
    const transformed = mapping.transform ? mapping.transform(rawValue) : rawValue;
    if (transformed === undefined || transformed === null || transformed === "" || Number.isNaN(transformed)) return;
    where[mapping.to] = transformed;
  });

  return where;
}

async function findEnterpriseByCode(code, enterpriseType, { activeOnly = true } = {}) {
  const normalizedCode = normalizeNullableText(code);
  if (!normalizedCode) return null;
  const row = await EnterpriseArchive.findOne({
    where: {
      enterprise_code: normalizedCode,
      enterprise_type: enterpriseType,
      delete_flag: 0,
    },
  });
  if (!row) {
    throw new HttpError(400, `${enterpriseType === "supplier" ? "供应商" : "生产厂商"}不存在`);
  }
  if (activeOnly && Number(row.status) !== 1) {
    throw new HttpError(400, `${enterpriseType === "supplier" ? "供应商" : "生产厂商"}已禁用`);
  }
  return row;
}

async function findCategoryById(id) {
  const normalizedId = normalizeNullableNumber(id);
  if (!normalizedId) return null;
  const row = await MaterialCategory.findOne({
    where: { id: normalizedId, delete_flag: 0 },
  });
  if (!row) {
    throw new HttpError(400, "上级分类不存在");
  }
  return row;
}

async function findMaterialByCode(code, { activeOnly = true } = {}) {
  const normalizedCode = normalizeNullableText(code);
  if (!normalizedCode) return null;
  const row = await MaterialArchive.findOne({
    where: { material_code: normalizedCode, delete_flag: 0 },
  });
  if (!row) {
    throw new HttpError(400, "物资不存在");
  }
  if (activeOnly && Number(row.status) !== 1) {
    throw new HttpError(400, "物资已禁用");
  }
  return row;
}

async function filterSupplyCatalogActiveLinks(data) {
  if (!data.length) return data;
  const [suppliers, materials] = await Promise.all([
    EnterpriseArchive.findAll({
      where: { delete_flag: 0, status: 1, enterprise_type: "supplier" },
      attributes: ["enterprise_code"],
    }),
    MaterialArchive.findAll({
      where: { delete_flag: 0, status: 1 },
      attributes: ["material_code"],
    }),
  ]);
  const supplierCodes = new Set(suppliers.map((row) => String(row.enterprise_code)));
  const materialCodes = new Set(materials.map((row) => String(row.material_code)));
  return data.filter((row) => {
    const supplierCode = row.raw?.supplier_code || row.supplierCode || row.name;
    const materialCode = row.raw?.material_code || row.materialCode || row.code;
    return supplierCodes.has(String(supplierCode || "")) && materialCodes.has(String(materialCode || ""));
  });
}

async function findWarehouseByCode(code, { activeOnly = true } = {}) {
  const normalizedCode = normalizeNullableText(code);
  if (!normalizedCode) return null;
  const row = await FirstWarehouseArchive.findOne({
    where: { warehouse_code: normalizedCode, delete_flag: 0 },
  });
  if (!row) {
    throw new HttpError(400, "库房不存在");
  }
  if (activeOnly && Number(row.status) !== 1) {
    throw new HttpError(400, "库房已禁用");
  }
  return row;
}

async function findActiveUserById(id) {
  const normalizedId = normalizeNullableNumber(id);
  if (!normalizedId) return null;
  const row = await SysUser.findOne({
    where: { id: normalizedId, delete_flag: 0, status: 1 },
  });
  if (!row) {
    throw new HttpError(400, "库管员不存在或已禁用");
  }
  return row;
}

async function ensureValidCategoryHierarchy(payload, currentRow = null) {
  const nextLevel = Number(payload.categoryLevel ?? currentRow?.category_level ?? 1);
  if (![1, 2, 3].includes(nextLevel)) {
    throw new HttpError(400, "分类级次仅支持 1-3 级");
  }

  const nextParentId =
    payload.parentId !== undefined
      ? normalizeNullableNumber(payload.parentId)
      : currentRow?.parent_id ?? null;

  if (nextLevel === 1 && nextParentId) {
    throw new HttpError(400, "一级分类不能选择上级分类");
  }

  if (nextLevel > 1 && !nextParentId) {
    throw new HttpError(400, "二级及以上分类必须选择上级分类");
  }

  if (!nextParentId) {
    return { categoryLevel: nextLevel, parentId: null };
  }

  if (currentRow && Number(currentRow.id) === Number(nextParentId)) {
    throw new HttpError(400, "上级分类不能选择自身");
  }

  let cursor = await findCategoryById(nextParentId);
  if (Number(cursor.category_level) !== nextLevel - 1) {
    throw new HttpError(400, `当前级次只能挂到 ${nextLevel - 1} 级分类下`);
  }

  while (currentRow && cursor?.parent_id) {
    if (Number(cursor.parent_id) === Number(currentRow.id)) {
      throw new HttpError(400, "上级分类不能选择当前分类的下级节点");
    }
    cursor = await findCategoryById(cursor.parent_id);
  }

  return { categoryLevel: nextLevel, parentId: nextParentId };
}

async function ensureCategoryDeleteAllowed(id) {
  const [childCount, materialCount] = await Promise.all([
    MaterialCategory.count({
      where: { parent_id: Number(id), delete_flag: 0 },
    }),
    MaterialArchive.count({
      where: { category_id: Number(id), delete_flag: 0 },
    }),
  ]);

  if (childCount > 0) {
    throw new HttpError(400, `当前分类下仍有 ${childCount} 个子分类，不能删除`);
  }

  if (materialCount > 0) {
    throw new HttpError(400, `当前分类下仍有关联物资 ${materialCount} 条，不能删除`);
  }
}

async function evaluateSupplyModeCandidate(candidate, options = {}) {
  const rows = await MaterialSupplierCatalog.findAll({
    where: { delete_flag: 0 },
    order: [["id", "ASC"]],
  });

  const activeRelations = rows
    .filter((row) => Number(row.id) !== Number(options.excludeId || 0))
    .filter((row) => Number(row.status) === 1)
    .map((row) => ({
      supplierCode: row.supplier_code,
      materialCode: row.material_code,
    }));

  if (Number(options.nextStatus ?? 1) === 1) {
    activeRelations.push(candidate);
  }

  const supplierCount = activeRelations.filter((item) => item.supplierCode === candidate.supplierCode).length;
  const materialCount = activeRelations.filter((item) => item.materialCode === candidate.materialCode).length;

  if (supplierCount > 1 && materialCount > 1) {
    throw new HttpError(400, "物资供货目录不允许形成多对多关系");
  }

  return materialCount > 1 ? "多对1" : supplierCount > 1 ? "1对多" : "1对1";
}

async function refreshSupplyModes() {
  const rows = await MaterialSupplierCatalog.findAll({
    where: { delete_flag: 0 },
    order: [["id", "ASC"]],
  });
  const activeRows = rows.filter((row) => Number(row.status) === 1);
  const supplierCounter = new Map();
  const materialCounter = new Map();

  activeRows.forEach((row) => {
    supplierCounter.set(row.supplier_code, (supplierCounter.get(row.supplier_code) || 0) + 1);
    materialCounter.set(row.material_code, (materialCounter.get(row.material_code) || 0) + 1);
  });

  await Promise.all(
    rows.map(async (row) => {
      if (Number(row.status) !== 1) return;
      const supplierCount = supplierCounter.get(row.supplier_code) || 0;
      const materialCount = materialCounter.get(row.material_code) || 0;
      const supplyMode = materialCount > 1 ? "多对1" : supplierCount > 1 ? "1对多" : "1对1";
      if (row.supply_mode !== supplyMode) {
        await row.update({ supply_mode: supplyMode, update_time: now() });
      }
    })
  );
}

async function normalizeDirectPayload(moduleKey, payload, currentRow = null) {
  switch (moduleKey) {
    case "enterprise-dict": {
      const enterpriseType = normalizeNullableText(payload.enterpriseType ?? currentRow?.enterprise_type);
      if (!["supplier", "manufacturer"].includes(enterpriseType)) {
        throw new HttpError(400, "企业类型仅支持供应商或生产厂商");
      }
      return { ...payload, enterpriseType };
    }
    case "material-categories": {
      const hierarchy = await ensureValidCategoryHierarchy(payload, currentRow);
      return { ...payload, ...hierarchy };
    }
    case "material-master": {
      const categoryId = normalizeNullableNumber(payload.categoryId ?? currentRow?.category_id);
      if (!categoryId) {
        throw new HttpError(400, "物资分类不能为空");
      }
      await findCategoryById(categoryId);
      const referencePriceSource = hasOwnValue(payload, "referencePrice")
        ? payload.referencePrice
        : currentRow?.reference_price;
      const referencePrice = normalizeNullableNumber(referencePriceSource);
      if (referencePrice != null && referencePrice < 0) {
        throw new HttpError(400, "参考价不能小于 0");
      }
      const manufacturerCode = normalizeNullableText(
        hasOwnValue(payload, "manufacturerCode") ? payload.manufacturerCode : currentRow?.manufacturer_code
      );
      if (manufacturerCode) {
        await findEnterpriseByCode(manufacturerCode, "manufacturer");
      }
      const supplierCode = normalizeNullableText(
        hasOwnValue(payload, "supplierCode") ? payload.supplierCode : currentRow?.supplier_code
      );
      if (supplierCode) {
        await findEnterpriseByCode(supplierCode, "supplier");
      }
      return {
        ...payload,
        categoryId,
        referencePrice: referencePrice == null ? null : Number(referencePrice.toFixed(2)),
        manufacturerCode,
        supplierCode,
      };
    }
    case "material-supplier-catalog": {
      if (currentRow) {
        throw new HttpError(400, "物资供货目录不支持编辑，请停用后新增关系");
      }
      const supplierCode = normalizeNullableText(payload.supplierCode);
      const materialCode = normalizeNullableText(payload.materialCode);
      if (!supplierCode || !materialCode) {
        throw new HttpError(400, "供应商和物资不能为空");
      }
      await Promise.all([
        findEnterpriseByCode(supplierCode, "supplier"),
        findMaterialByCode(materialCode),
      ]);
      return {
        ...payload,
        supplierCode,
        materialCode,
        supplyMode: await evaluateSupplyModeCandidate({ supplierCode, materialCode }),
      };
    }
    case "warehouse-archives": {
      const code = normalizeNullableText(payload.code ?? currentRow?.warehouse_code);
      const name = normalizeNullableText(payload.name ?? currentRow?.warehouse_name);
      const warehouseLevel = normalizeNullableText(payload.warehouseLevel ?? currentRow?.warehouse_level);
      const monthlySettleMode = normalizeNullableText(payload.monthlySettleMode ?? currentRow?.monthly_settle_mode);
      const inboundMode = normalizeNullableText(payload.inboundMode ?? currentRow?.inbound_mode);
      if (!code || !name) {
        throw new HttpError(400, "库房编码、库房名称不能为空");
      }
      ensureMaxLength(code, 15, "库房编码");
      ensureMaxLength(name, 50, "库房名称");
      if (!warehouseLevel || !monthlySettleMode || !inboundMode) {
        throw new HttpError(400, "库房级别、月结方式、入库方式不能为空");
      }
      ensureAllowedValue(warehouseLevel, warehouseLevelValues, "库房级别");
      ensureAllowedValue(monthlySettleMode, monthlySettleModeValues, "月结方式");
      ensureAllowedValue(inboundMode, inboundModeValues, "入库方式");
      const managerUserId = normalizeNullableNumber(payload.managerUserId ?? currentRow?.manager_user_id);
      if (managerUserId) {
        await findActiveUserById(managerUserId);
      }
      const receiveConfirmFlag = normalizeFlag(payload.receiveConfirmFlag ?? currentRow?.receive_confirm_flag);
      const monthlyAuthFlag = normalizeFlag(payload.monthlyAuthFlag ?? currentRow?.monthly_auth_flag);
      const unfinishedRestrictFlag = normalizeFlag(payload.unfinishedRestrictFlag ?? currentRow?.unfinished_restrict_flag);
      const userPermissionFlag = normalizeFlag(payload.userPermissionFlag ?? currentRow?.user_permission_flag);
      return {
        ...payload,
        code,
        name,
        warehouseLevel,
        monthlySettleMode,
        inboundMode,
        managerUserId,
        receiveConfirmFlag,
        monthlyAuthFlag,
        unfinishedRestrictFlag,
        userPermissionFlag,
      };
    }
    case "base-dictionaries": {
      const dictType = normalizeNullableText(
        payload.dictType ?? currentRow?.dict_type
      );
      const dictSource = normalizeNullableText(
        payload.dictSource ?? currentRow?.dict_source ?? "custom"
      );
      if (!dictType) {
        throw new HttpError(400, "字典类型不能为空");
      }
      ensureAllowedValue(dictType, dictionaryTypeValues, "字典类型");
      ensureAllowedValue(dictSource, dictionarySourceValues, "字典来源");
      if (!currentRow && dictSource === "system") {
        throw new HttpError(400, "系统预置字典仅允许系统初始化生成");
      }
      if (currentRow?.dict_source === "system" && payload.dictSource !== undefined && dictSource !== "system") {
        throw new HttpError(400, "系统预置字典不允许修改来源");
      }
      return {
        ...payload,
        dictType,
        dictSource,
      };
    }
    case "inventory-opening": {
      const materialCode = normalizeNullableText(payload.materialCode ?? currentRow?.material_code);
      const warehouseCode = normalizeNullableText(payload.warehouseCode ?? currentRow?.warehouse_code);
      const openingQtySource = payload.openingQty ?? currentRow?.opening_qty;
      const openingQtyText = normalizeNullableText(openingQtySource);
      const openingQty = normalizeNullableNumber(openingQtySource);
      if (!materialCode || !warehouseCode || openingQty == null) {
        throw new HttpError(400, "物资、库房和期初数量不能为空");
      }
      if (decimalPlaces(openingQtyText) > 2) {
        throw new HttpError(400, "期初数量最多保留 2 位小数");
      }
      const normalizedOpeningQty = Number(openingQty.toFixed(2));
      if (!(normalizedOpeningQty > 0)) {
        throw new HttpError(400, "期初数量必须大于 0，且最多保留 2 位小数");
      }
      const auditStatus = normalizeNullableText(payload.bizStatus ?? currentRow?.audit_status ?? "待审核") || "待审核";
      ensureAllowedValue(auditStatus, inventoryAuditStatusValues, "审核状态");
      const [material] = await Promise.all([
        findMaterialByCode(materialCode),
        findWarehouseByCode(warehouseCode),
      ]);
      return {
        ...payload,
        materialCode,
        warehouseCode,
        openingQty: normalizedOpeningQty,
        unit: normalizeNullableText(material?.unit ?? ""),
        bizStatus: auditStatus,
      };
    }
    case "accounting-periods": {
      const startDate = normalizeNullableDate(payload.startDate ?? currentRow?.start_date);
      const endDate = normalizeNullableDate(payload.endDate ?? currentRow?.end_date);
      const periodType = normalizeNullableText(payload.bizStatus ?? currentRow?.period_type)
        || inferAccountingPeriodType({
          period_code: payload.code ?? currentRow?.period_code,
          start_date: startDate,
          end_date: endDate,
        });
      if (!startDate || !endDate) {
        throw new HttpError(400, "开始日期和结束日期不能为空");
      }
      if (endDate < startDate) {
        throw new HttpError(400, "结束日期不能早于开始日期");
      }
      ensureAllowedValue(periodType, accountingPeriodTypeValues, "期间类型");
      return {
        ...payload,
        startDate,
        endDate,
        bizStatus: periodType,
        status: payload.status ?? currentRow?.status ?? 0,
      };
    }
    case "document-number-rules": {
      const billType = normalizeNullableText(payload.code ?? currentRow?.bill_type);
      const ruleName = normalizeNullableText(payload.name ?? currentRow?.rule_name);
      if (!billType || !ruleName) {
        throw new HttpError(400, "单据类型和规则名称不能为空");
      }
      ensureAllowedValue(billType, documentBillTypeValues, "单据类型");
      ensureMaxLength(ruleName, 50, "规则名称");
      const prefix = ensureDocumentNumberPart(payload.prefix ?? currentRow?.prefix, "前缀");
      const suffix = ensureDocumentNumberPart(payload.suffix ?? currentRow?.suffix, "后缀");
      const serialLength = normalizeNullableNumber(payload.serialLength ?? currentRow?.serial_length ?? 6);
      const startSerialNo = normalizeNullableNumber(payload.startSerialNo ?? currentRow?.start_serial_no ?? 1);
      const currentSerialNo = normalizeNullableNumber(
        payload.currentSerialNo ?? currentRow?.current_serial_no ?? startSerialNo
      );
      if (!Number.isInteger(serialLength) || serialLength < 1 || serialLength > 10) {
        throw new HttpError(400, "流水位数必须在 1-10 之间");
      }
      if (!Number.isInteger(startSerialNo) || startSerialNo < 1 || !Number.isInteger(currentSerialNo) || currentSerialNo < 1) {
        throw new HttpError(400, "起始流水号和当前流水号必须大于 0");
      }
      if (currentSerialNo < startSerialNo) {
        throw new HttpError(400, "当前流水号不能小于起始流水号");
      }
      return {
        ...payload,
        code: billType,
        name: ruleName,
        prefix,
        suffix,
        serialLength,
        startSerialNo,
        currentSerialNo,
      };
    }
    default:
      return payload;
  }
}

function normalizeWriteError(moduleKey, error) {
  if (error?.name === "SequelizeUniqueConstraintError") {
    const messageMap = {
      "material-supplier-catalog": "物资与供应商关系已存在，请勿重复新增",
      "inventory-opening": "相同物资和库房的期初记录已存在",
      "accounting-periods": "期间编码已存在",
      "document-number-rules": "单据类型已存在对应规则",
    };
    throw new HttpError(400, messageMap[moduleKey] || "编码或关键字段已存在");
  }
  if (error?.name === "SequelizeDatabaseError" && error?.parent?.code === "ER_DATA_TOO_LONG") {
    const column = String(error.parent.sqlMessage || "").match(/column '([^']+)'/)?.[1] || "";
    const columnLabelMap = {
      category_code: "分类编码",
      category_name: "分类名称",
      remark: "备注",
      warehouse_code: "库房编码",
      warehouse_name: "库房名称",
      enterprise_code: "编码",
      enterprise_name: "名称",
      org_code: "组织机构代码",
      legal_person: "法人",
      tax_code: "税号",
      contact_address: "联系地址",
      bank_info: "开户银行及账号",
      material_code: "物资编码",
      material_name: "物资名称",
      package_unit: "包装单位",
      package_description: "包装说明",
      brand: "品牌",
      supplier_code: "供应商",
      manufacturer_code: "生产厂商",
    };
    throw new HttpError(400, `${columnLabelMap[column] || "字段"}长度超出限制，请缩短后重试`);
  }
  throw error;
}

function toGenericRecord(moduleKey, item) {
  const spec = directSpecs[moduleKey];
  if (!spec) return null;
  const mappedValues = {};
  for (const [from, to] of spec.mappings) {
    mappedValues[from] = item[to];
  }
  if (moduleKey === "accounting-periods") {
    mappedValues.bizStatus = inferAccountingPeriodType(item);
  }
  const defaultBizStatus = moduleKey === "inventory-opening" ? "待审核" : "draft";
  return {
    id: item.id,
    ...mappedValues,
    code: item[spec.codeField] || "",
    name: item[spec.nameField] || item[spec.codeField] || "",
    status: spec.statusField ? item[spec.statusField] : 1,
    bizStatus: spec.bizStatusField ? item[spec.bizStatusField] || defaultBizStatus : "draft",
    deleteFlag: item.delete_flag ?? 0,
    createTime: toIso(item.create_time),
    updateTime: toIso(item.update_time),
    raw: item.toJSON(),
  };
}

async function listDirectRecords(moduleKey, query = {}) {
  const spec = directSpecs[moduleKey];
  if (moduleKey === "material-supplier-catalog") {
    await refreshSupplyModes();
  }
  const keyword = String(query.keyword || "").trim();
  const status = query.status;
  const exactQuery = moduleKey === "accounting-periods"
    ? { ...query, bizStatus: "" }
    : query;
  const where = {
    delete_flag: 0,
    ...buildLikeWhere(keyword, [spec.codeField, spec.nameField].filter(Boolean)),
    ...buildExactWhere(spec, exactQuery),
  };
  if (spec.statusField && status !== undefined && status !== "") {
    where[spec.statusField] = Number.isNaN(Number(status)) ? status : Number(status);
  }
  const rows = await spec.model.findAll({ where, order: [["id", "DESC"]] });
  let data = rows.map((item) => toGenericRecord(moduleKey, item));
  if (moduleKey === "material-supplier-catalog") {
    data = await filterSupplyCatalogActiveLinks(data);
  }
  if (moduleKey === "accounting-periods" && query.bizStatus) {
    data = data.filter((item) => item.bizStatus === query.bizStatus);
  }
  return {
    total: data.length,
    page: Math.max(Number(query.page || 1), 1),
    pageSize: Math.max(Number(query.pageSize || 20), 1),
    data,
  };
}

async function getDirectRecord(moduleKey, id) {
  const spec = directSpecs[moduleKey];
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  return toGenericRecord(moduleKey, row);
}

async function createDirectRecord(moduleKey, payload) {
  const spec = directSpecs[moduleKey];
  try {
    const normalizedPayload = await normalizeDirectPayload(moduleKey, payload);
    const data = pickDefined(normalizedPayload, spec.mappings);
    data[spec.codeField] = data[spec.codeField] || normalizedPayload.code || `${moduleKey}-${Date.now()}`;
    if (spec.nameField && !data[spec.nameField]) {
      data[spec.nameField] = normalizedPayload.name || normalizedPayload.title || data[spec.codeField];
    }
    if (spec.statusField && data[spec.statusField] === undefined) data[spec.statusField] = normalizedPayload.status ?? 1;
    if (spec.bizStatusField && data[spec.bizStatusField] === undefined) data[spec.bizStatusField] = normalizedPayload.bizStatus || "draft";
    data.create_time = now();
    data.update_time = now();
    data.delete_flag = 0;
    const row = await spec.model.create(data);
    if (moduleKey === "material-supplier-catalog") {
      await refreshSupplyModes();
    }
    return getDirectRecord(moduleKey, row.id);
  } catch (error) {
    normalizeWriteError(moduleKey, error);
  }
}

async function updateDirectRecord(moduleKey, id, payload) {
  const spec = directSpecs[moduleKey];
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  if (moduleKey === "accounting-periods" && Number(row.status) === 1) {
    throw new HttpError(400, "已启用的会计期间仅可查看，不允许修改");
  }
  try {
    const normalizedPayload = await normalizeDirectPayload(moduleKey, payload, row);
    const data = pickDefined(normalizedPayload, spec.mappings);
    if (spec.statusField && normalizedPayload.status !== undefined) data[spec.statusField] = normalizedPayload.status;
    if (spec.bizStatusField && normalizedPayload.bizStatus !== undefined) data[spec.bizStatusField] = normalizedPayload.bizStatus;
    data.update_time = now();
    await row.update(data);
    if (moduleKey === "material-supplier-catalog") {
      await refreshSupplyModes();
    }
    return getDirectRecord(moduleKey, id);
  } catch (error) {
    normalizeWriteError(moduleKey, error);
  }
}

async function removeDirectRecord(moduleKey, id) {
  const spec = directSpecs[moduleKey];
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  if (moduleKey === "material-categories") {
    await ensureCategoryDeleteAllowed(id);
  }
  if (moduleKey === "material-supplier-catalog") {
    throw new HttpError(400, "物资供货目录不支持删除，请改用停用");
  }
  if (moduleKey === "base-dictionaries" && row.dict_source === "system") {
    throw new HttpError(400, "系统预置字典不允许删除");
  }
  if (moduleKey === "accounting-periods" && Number(row.status) === 1) {
    throw new HttpError(400, "已启用的会计期间不允许删除");
  }
  const data = { delete_flag: 1, update_time: now() };
  if (spec.statusField) data[spec.statusField] = 0;
  if (spec.bizStatusField) data[spec.bizStatusField] = "deleted";
  await row.update(data);
  return toGenericRecord(moduleKey, row);
}

async function setDirectEnabled(moduleKey, id, enabled) {
  const spec = directSpecs[moduleKey];
  if (!spec.statusField) {
    return updateDirectRecord(moduleKey, id, { status: enabled ? 1 : 0 });
  }
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  if (moduleKey === "accounting-periods" && Number(row.status) === 1 && !enabled) {
    throw new HttpError(400, "已启用的会计期间仅可查看，不允许禁用");
  }
  if (moduleKey === "material-supplier-catalog" && enabled) {
    const supplierCode = normalizeNullableText(row.supplier_code);
    const materialCode = normalizeNullableText(row.material_code);
    await Promise.all([
      findEnterpriseByCode(supplierCode, "supplier"),
      findMaterialByCode(materialCode),
    ]);
    await evaluateSupplyModeCandidate(
      { supplierCode, materialCode },
      { excludeId: row.id, nextStatus: 1 }
    );
  }
  await row.update({ [spec.statusField]: enabled ? 1 : 0, update_time: now() });
  if (moduleKey === "material-supplier-catalog") {
    await refreshSupplyModes();
  }
  return getDirectRecord(moduleKey, id);
}

async function setDirectBizStatus(moduleKey, id, bizStatus) {
  const spec = directSpecs[moduleKey];
  if (!spec.bizStatusField) return getDirectRecord(moduleKey, id);
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  await row.update({ [spec.bizStatusField]: bizStatus, update_time: now() });
  return getDirectRecord(moduleKey, id);
}

async function listDirectTemplates(moduleKey) {
  const model = templateSpecs[moduleKey];
  if (!model) return listGenericTemplates("prd", moduleKey);
  const rows = await model.findAll({ where: { delete_flag: 0 }, order: [["id", "DESC"]] });
  return rows.map((row) => ({
    id: row.id,
    templateName: row.template_name,
    templateType: row.template_type ?? row.report_type ?? moduleKey,
    isDefault: row.is_default,
    content: row.template_content,
    createUser: row.create_user,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
    deleteFlag: row.delete_flag,
  }));
}

async function createDirectTemplate(moduleKey, payload) {
  const model = templateSpecs[moduleKey];
  if (!model) return createGenericTemplate("prd", moduleKey, payload);
  const row = await model.create({
    template_name: payload.templateName || `${moduleKey}-template-${Date.now()}`,
    ...(moduleKey === "report-center"
      ? { report_type: payload.templateType || moduleKey }
      : { template_type: payload.templateType || moduleKey }),
    template_content: payload.content || { sections: [] },
    is_default: payload.isDefault ? 1 : 0,
    create_user: payload.createUser || "admin",
    create_time: now(),
    update_time: now(),
    delete_flag: 0,
  });
  if (payload.isDefault) {
    const defaultWhere = {
      id: { [Op.ne]: row.id },
      delete_flag: 0,
      ...(moduleKey === "report-center"
        ? { report_type: payload.templateType || moduleKey }
        : { template_type: payload.templateType || moduleKey }),
    };
    await model.update(
      { is_default: 0, update_time: now() },
      { where: defaultWhere }
    );
  }
  return {
    id: row.id,
    templateName: row.template_name,
    templateType: row.template_type ?? row.report_type ?? moduleKey,
    isDefault: row.is_default,
    content: row.template_content,
    createUser: row.create_user,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
    deleteFlag: row.delete_flag,
  };
}

async function updateDirectTemplate(moduleKey, id, payload) {
  const model = templateSpecs[moduleKey];
  if (!model) return updateGenericTemplate("prd", moduleKey, id, payload);
  const row = await model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Template not found");
  const data = {
    update_time: now(),
  };
  if (payload.templateName !== undefined) data.template_name = payload.templateName;
  if (payload.content !== undefined) data.template_content = payload.content;
  if (payload.isDefault !== undefined) data.is_default = payload.isDefault ? 1 : 0;
  if (payload.deleteFlag !== undefined) data.delete_flag = payload.deleteFlag ? 1 : 0;
  if (payload.templateType !== undefined) {
    if (moduleKey === "report-center") data.report_type = payload.templateType;
    else data.template_type = payload.templateType;
  }
  await row.update(data);
  if (payload.isDefault === 1) {
    const defaultWhere = {
      id: { [Op.ne]: row.id },
      delete_flag: 0,
      ...(moduleKey === "report-center"
        ? { report_type: data.report_type ?? row.report_type ?? moduleKey }
        : { template_type: data.template_type ?? row.template_type ?? moduleKey }),
    };
    await model.update(
      { is_default: 0, update_time: now() },
      { where: defaultWhere }
    );
    await row.update({ is_default: 1, update_time: now() });
  }
  return {
    id: row.id,
    templateName: row.template_name,
    templateType: row.template_type ?? row.report_type ?? moduleKey,
    isDefault: row.is_default,
    content: row.template_content,
    createUser: row.create_user,
    createTime: toIso(row.create_time),
    updateTime: toIso(row.update_time),
    deleteFlag: row.delete_flag,
  };
}

export function hasDirectModule(moduleKey) {
  return Boolean(directSpecs[moduleKey]) || ["users", "organizations", "roles", "permissions"].includes(moduleKey);
}

export async function listDirectModuleRecords(moduleKey, query = {}) {
  if (moduleKey === "users") {
    const data = await listUsersService(query);
    return { total: data.length, page: 1, pageSize: data.length || 20, data };
  }
  if (moduleKey === "organizations") {
    const data = await listOrganizationsService(query);
    return { total: data.length, page: 1, pageSize: data.length || 20, data };
  }
  if (moduleKey === "roles") {
    const data = await listRolesService(query);
    return { total: data.length, page: 1, pageSize: data.length || 20, data };
  }
  if (moduleKey === "permissions") {
    const data = await listPermissionsService(query);
    return { total: data.length, page: 1, pageSize: data.length || 20, data };
  }
  return listDirectRecords(moduleKey, query);
}

export async function getDirectModuleRecord(moduleKey, id) {
  if (moduleKey === "users") return getUserService(id);
  return getDirectRecord(moduleKey, id);
}

export async function createDirectModuleRecord(moduleKey, payload) {
  if (moduleKey === "users") return createUserService(payload);
  if (moduleKey === "organizations") return createOrganizationService(payload);
  if (moduleKey === "roles") return createRoleService(payload);
  if (moduleKey === "permissions") return createPermissionService(payload);
  return createDirectRecord(moduleKey, payload);
}

export async function updateDirectModuleRecord(moduleKey, id, payload) {
  if (moduleKey === "users") return updateUserService(id, payload);
  if (moduleKey === "organizations") return updateOrganizationService(id, payload);
  if (moduleKey === "roles") return updateRoleService(id, payload);
  if (moduleKey === "permissions") return updatePermissionService(id, payload);
  return updateDirectRecord(moduleKey, id, payload);
}

export async function removeDirectModuleRecord(moduleKey, id) {
  if (moduleKey === "users") return deleteUserService(id);
  if (moduleKey === "organizations") return deleteOrganizationService(id);
  if (moduleKey === "roles") return deleteRoleService(id);
  if (moduleKey === "permissions") return deletePermissionService(id);
  return removeDirectRecord(moduleKey, id);
}

export async function setDirectModuleEnabled(moduleKey, id, enabled) {
  if (moduleKey === "users") {
    const [result] = await setUserStatusService([id], enabled ? 1 : 0);
    return result;
  }
  return setDirectEnabled(moduleKey, id, enabled);
}

export async function setDirectModuleBizStatus(moduleKey, id, bizStatus, comment = "") {
  if (moduleKey === "users" && bizStatus === "passwordReset") {
    return resetPasswordService([id], { comment });
  }
  return setDirectBizStatus(moduleKey, id, bizStatus);
}

export async function resetDirectUserPassword(id) {
  return resetPasswordService([id], {});
}

export async function listDirectModuleTemplates(moduleKey) {
  return listDirectTemplates(moduleKey);
}

export async function createDirectModuleTemplate(moduleKey, payload) {
  return createDirectTemplate(moduleKey, payload);
}

export async function updateDirectModuleTemplate(moduleKey, id, payload) {
  return updateDirectTemplate(moduleKey, id, payload);
}

export async function deleteDirectModuleTemplate(moduleKey, id) {
  return updateDirectTemplate(moduleKey, id, { isDefault: 0, deleteFlag: 1 });
}

export async function setDirectModuleDefaultTemplate(moduleKey, id) {
  return updateDirectTemplate(moduleKey, id, { isDefault: 1 });
}

export async function saveDirectReportLog(action, reportType, detail) {
  await ReportOperationLog.create({
    operate_user: detail?.operator || "admin",
    operate_time: now(),
    operate_type: action,
    operate_content: JSON.stringify({ reportType, ...detail }),
    ip_address: detail?.ipAddress || "127.0.0.1",
    remark: detail?.operateResult || detail?.remark || "success",
  });
}

export async function listDirectReportLogs(query = {}) {
  const where = {};
  if (query.action) where.operate_type = query.action;
  if (query.operator) {
    where.operate_user = { [Op.like]: `%${String(query.operator).trim()}%` };
  }
  if (query.startTime || query.endTime) {
    where.operate_time = {};
    if (query.startTime) where.operate_time[Op.gte] = new Date(query.startTime);
    if (query.endTime) where.operate_time[Op.lte] = new Date(query.endTime);
  }
  const rows = await ReportOperationLog.findAll({ where, order: [["operate_time", "DESC"]] });
  return rows.map((row) => ({
    id: row.id,
    action: row.operate_type,
    reportType: (() => {
      try {
        return JSON.parse(row.operate_content || "{}").reportType || "";
      } catch {
        return "";
      }
    })(),
    detail: row.operate_content,
    operateTime: toIso(row.operate_time),
    operateUser: row.operate_user,
    ipAddress: row.ip_address || "",
    operateResult: row.remark || "success",
  })).filter((row) => !query.reportType || row.reportType === query.reportType);
}

export async function saveDirectReportPreference(userId, reportType, filters) {
  const normalizedUserId = Number.isFinite(Number(userId)) ? Number(userId) : null;
  if (!normalizedUserId) return null;
  const user = await SysUser.findByPk(normalizedUserId);
  if (!user) return null;
  const [row] = await ReportQueryPreference.findOrCreate({
    where: { user_id: normalizedUserId, report_type: reportType },
    defaults: {
      user_id: normalizedUserId,
      report_type: reportType,
      query_filters: filters,
      update_time: now(),
    },
  });
  await row.update({ query_filters: filters, update_time: now() });
}

export async function getDirectReportPreference(userId = "0", reportType = "inventory-current") {
  const normalizedUserId = Number.isFinite(Number(userId)) ? Number(userId) : null;
  if (!normalizedUserId) return null;
  const user = await SysUser.findByPk(normalizedUserId);
  if (!user) return null;
  const row = await ReportQueryPreference.findOne({
    where: { user_id: normalizedUserId, report_type: reportType },
  });
  if (!row) return null;
  return {
    reportType: row.report_type,
    filters: row.query_filters,
    updateTime: toIso(row.update_time),
  };
}
