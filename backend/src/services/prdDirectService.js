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
      ["contactPerson", "contact_person"],
      ["contactPhone", "contact_phone"],
      ["address", "address"],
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
      ["parentId", "parent_id", Number],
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
      ["categoryId", "category_id", Number],
      ["referencePrice", "reference_price", Number],
      ["manufacturerCode", "manufacturer_code"],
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
      ["managerUserId", "manager_user_id", Number],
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

function buildLikeWhere(keyword, columns) {
  if (!keyword) return {};
  return {
    [Op.or]: columns.map((column) => ({
      [column]: { [Op.like]: `%${keyword}%` },
    })),
  };
}

function toGenericRecord(moduleKey, item) {
  const spec = directSpecs[moduleKey];
  if (!spec) return null;
  return {
    id: item.id,
    code: item[spec.codeField] || "",
    name: item[spec.nameField] || item[spec.codeField] || "",
    status: spec.statusField ? item[spec.statusField] : 1,
    bizStatus: spec.bizStatusField ? item[spec.bizStatusField] || "draft" : "draft",
    deleteFlag: item.delete_flag ?? 0,
    createTime: toIso(item.create_time),
    updateTime: toIso(item.update_time),
    raw: item.toJSON(),
  };
}

async function listDirectRecords(moduleKey, query = {}) {
  const spec = directSpecs[moduleKey];
  const keyword = String(query.keyword || "").trim();
  const status = query.status;
  const where = {
    delete_flag: 0,
    ...buildLikeWhere(keyword, [spec.codeField, spec.nameField].filter(Boolean)),
  };
  if (spec.statusField && status !== undefined && status !== "") {
    where[spec.statusField] = Number.isNaN(Number(status)) ? status : Number(status);
  }
  const rows = await spec.model.findAll({ where, order: [["id", "DESC"]] });
  const data = rows.map((item) => toGenericRecord(moduleKey, item));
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
  const data = pickDefined(payload, spec.mappings);
  data[spec.codeField] = data[spec.codeField] || payload.code || `${moduleKey}-${Date.now()}`;
  if (spec.nameField && !data[spec.nameField]) {
    data[spec.nameField] = payload.name || payload.title || data[spec.codeField];
  }
  if (spec.statusField && data[spec.statusField] === undefined) data[spec.statusField] = payload.status ?? 1;
  if (spec.bizStatusField && data[spec.bizStatusField] === undefined) data[spec.bizStatusField] = payload.bizStatus || "draft";
  data.create_time = now();
  data.update_time = now();
  data.delete_flag = 0;
  const row = await spec.model.create(data);
  return getDirectRecord(moduleKey, row.id);
}

async function updateDirectRecord(moduleKey, id, payload) {
  const spec = directSpecs[moduleKey];
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
  const data = pickDefined(payload, spec.mappings);
  if (spec.statusField && payload.status !== undefined) data[spec.statusField] = payload.status;
  if (spec.bizStatusField && payload.bizStatus !== undefined) data[spec.bizStatusField] = payload.bizStatus;
  data.update_time = now();
  await row.update(data);
  return getDirectRecord(moduleKey, id);
}

async function removeDirectRecord(moduleKey, id) {
  const spec = directSpecs[moduleKey];
  const row = await spec.model.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!row) throw new HttpError(404, "Record not found");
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
  await row.update({ [spec.statusField]: enabled ? 1 : 0, update_time: now() });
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
    await model.update(
      { is_default: 0, update_time: now() },
      { where: { id: { [Op.ne]: row.id }, delete_flag: 0 } }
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
    await model.update(
      { is_default: 0, update_time: now() },
      { where: { id: { [Op.ne]: row.id }, delete_flag: 0 } }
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
    remark: detail?.remark || "",
  });
}

export async function listDirectReportLogs(query = {}) {
  const where = {};
  if (query.action) where.operate_type = query.action;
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
