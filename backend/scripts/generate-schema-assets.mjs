//自动化代码生成脚本，用于生成项目的模型和数据库建表

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..", "..");
const backendRoot = path.resolve(projectRoot, "backend");
const modelsDir = path.resolve(backendRoot, "src", "models");
const sqlFilePath = path.resolve(projectRoot, "DATABASE_SQL.sql");

const ID = () => ({ type: "BIGINT", sequelize: "DataTypes.BIGINT", allowNull: false, primaryKey: true, autoIncrement: true });
const BIGINT = (allowNull = true) => ({ type: "BIGINT", sequelize: "DataTypes.BIGINT", allowNull });
const INT = (allowNull = true) => ({ type: "INT", sequelize: "DataTypes.INTEGER", allowNull });
const TINYINT = (allowNull = true, defaultValue) => ({ type: "TINYINT", sequelize: "DataTypes.TINYINT", allowNull, ...(defaultValue !== undefined ? { defaultValue } : {}) });
const STRING = (length = 255, allowNull = true, defaultValue) => ({
  type: `VARCHAR(${length})`,
  sequelize: `DataTypes.STRING(${length})`,
  allowNull,
  ...(defaultValue !== undefined ? { defaultValue } : {}),
});
const TEXT = (allowNull = true) => ({ type: "TEXT", sequelize: "DataTypes.TEXT", allowNull });
const JSON_TYPE = (allowNull = true) => ({ type: "JSON", sequelize: "DataTypes.JSON", allowNull });
const DATETIME = (allowNull = true) => ({ type: "DATETIME", sequelize: "DataTypes.DATE", allowNull });
const DATEONLY = (allowNull = true) => ({ type: "DATE", sequelize: "DataTypes.DATEONLY", allowNull });
const DECIMAL = (precision = 14, scale = 2, allowNull = true) => ({ type: `DECIMAL(${precision},${scale})`, sequelize: `DataTypes.DECIMAL(${precision}, ${scale})`, allowNull });

const baseFields = () => ({ id: ID(), create_time: DATETIME(false), update_time: DATETIME(false), delete_flag: TINYINT(false, 0) });
const printTemplateFields = () => ({ id: ID(), template_name: STRING(50, false), template_type: STRING(30, false), template_content: JSON_TYPE(false), is_default: TINYINT(false, 0), create_user: STRING(20), create_time: DATETIME(false), update_time: DATETIME(false), delete_flag: TINYINT(false, 0) });
const approvalFields = (parentField) => ({ id: ID(), [parentField]: BIGINT(false), approval_node: STRING(50, false), approver: STRING(20, false), approval_result: STRING(20, false), reject_reason: STRING(255), approval_time: DATETIME(), create_time: DATETIME(false) });
const commonDetailFields = (parentField, actionPrefix) => ({ id: ID(), [parentField]: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), [`${actionPrefix}_quantity`]: DECIMAL(14, 4, false), unit_price: DECIMAL(14, 2), amount: DECIMAL(14, 2), remark: STRING(255) });

const tables = [
  { tableName: "t_sys_org", modelName: "SysOrg", fields: { ...baseFields(), org_code: STRING(10, false), org_name: STRING(50, false), parent_id: BIGINT(), leader_id: BIGINT(), contact: STRING(20) }, indexes: [{ name: "uk_sys_org_code", unique: true, fields: ["org_code"] }, { name: "uk_sys_org_name", unique: true, fields: ["org_name"] }, { name: "idx_sys_org_parent_id", fields: ["parent_id"] }, { name: "idx_sys_org_leader_id", fields: ["leader_id"] }] },
  { tableName: "t_sys_user", modelName: "SysUser", fields: { ...baseFields(), username: STRING(20, false), password: STRING(100, false), real_name: STRING(20, false), phone: STRING(11), email: STRING(50), org_id: BIGINT(false), status: TINYINT(false, 1) }, indexes: [{ name: "uk_sys_user_username", unique: true, fields: ["username"] }, { name: "idx_sys_user_org_id", fields: ["org_id"] }, { name: "idx_sys_user_status", fields: ["status"] }] },
  { tableName: "t_sys_role", modelName: "SysRole", fields: { ...baseFields(), role_name: STRING(30, false), role_desc: STRING(100) }, indexes: [{ name: "uk_sys_role_name", unique: true, fields: ["role_name"] }] },
  { tableName: "t_sys_permission", modelName: "SysPermission", fields: { ...baseFields(), perm_name: STRING(50, false), perm_code: STRING(50, false), perm_type: TINYINT(false), parent_id: BIGINT() }, indexes: [{ name: "uk_sys_permission_code", unique: true, fields: ["perm_code"] }, { name: "idx_sys_permission_parent_id", fields: ["parent_id"] }] },
  { tableName: "t_sys_user_role", modelName: "SysUserRole", fields: { id: ID(), user_id: BIGINT(false), role_id: BIGINT(false), create_time: DATETIME(false) }, indexes: [{ name: "uk_sys_user_role", unique: true, fields: ["user_id", "role_id"] }, { name: "idx_sys_user_role_user_id", fields: ["user_id"] }, { name: "idx_sys_user_role_role_id", fields: ["role_id"] }] },
  { tableName: "t_sys_role_perm", modelName: "SysRolePerm", fields: { id: ID(), role_id: BIGINT(false), perm_id: BIGINT(false), create_time: DATETIME(false) }, indexes: [{ name: "uk_sys_role_perm", unique: true, fields: ["role_id", "perm_id"] }, { name: "idx_sys_role_perm_role_id", fields: ["role_id"] }, { name: "idx_sys_role_perm_perm_id", fields: ["perm_id"] }] },
  { tableName: "t_sys_operation_log", modelName: "SysOperationLog", fields: { id: ID(), operate_user: STRING(20), operate_type: STRING(30, false), target_type: STRING(30), target_id: BIGINT(), operate_content: STRING(500, false), ip_address: STRING(50), operate_time: DATETIME(false) }, indexes: [{ name: "idx_sys_operation_log_operate_time", fields: ["operate_time"] }, { name: "idx_sys_operation_log_target", fields: ["target_type", "target_id"] }] },
  { tableName: "t_enterprise_archive", modelName: "EnterpriseArchive", fields: { ...baseFields(), enterprise_code: STRING(20, false), enterprise_name: STRING(100, false), enterprise_type: STRING(20, false), contact_person: STRING(50), contact_phone: STRING(20), address: STRING(255), supply_scope: TEXT(), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_enterprise_archive_code", unique: true, fields: ["enterprise_code"] }, { name: "idx_enterprise_archive_type", fields: ["enterprise_type"] }, { name: "idx_enterprise_archive_status", fields: ["status"] }] },
  { tableName: "t_material_category", modelName: "MaterialCategory", fields: { ...baseFields(), category_code: STRING(20, false), category_name: STRING(100, false), parent_id: BIGINT(), category_level: INT(), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_material_category_code", unique: true, fields: ["category_code"] }, { name: "idx_material_category_parent_id", fields: ["parent_id"] }, { name: "idx_material_category_status", fields: ["status"] }] },
  { tableName: "t_material_archive", modelName: "MaterialArchive", fields: { ...baseFields(), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), category_id: BIGINT(), reference_price: DECIMAL(14, 2), manufacturer_code: STRING(20), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_material_archive_code", unique: true, fields: ["material_code"] }, { name: "idx_material_archive_category_id", fields: ["category_id"] }, { name: "idx_material_archive_status", fields: ["status"] }] },
  { tableName: "t_material_supplier_catalog", modelName: "MaterialSupplierCatalog", fields: { ...baseFields(), material_code: STRING(20, false), supplier_code: STRING(20, false), supply_mode: STRING(30), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_material_supplier_catalog", unique: true, fields: ["material_code", "supplier_code"] }, { name: "idx_material_supplier_catalog_status", fields: ["status"] }] },
  { tableName: "t_first_warehouse_archive", modelName: "FirstWarehouseArchive", fields: { ...baseFields(), warehouse_code: STRING(20, false), warehouse_name: STRING(100, false), warehouse_level: STRING(20), monthly_settle_mode: STRING(20), inbound_mode: STRING(20), manager_user_id: BIGINT(), warehouse_status: STRING(20), last_monthly_time: DATETIME(), seal_start_time: DATETIME(), seal_end_time: DATETIME(), receive_confirm_flag: TINYINT(false, 0), monthly_auth_flag: TINYINT(false, 0), unfinished_restrict_flag: TINYINT(false, 0), user_permission_flag: TINYINT(false, 0), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_archive_code", unique: true, fields: ["warehouse_code"] }, { name: "idx_first_warehouse_archive_manager_user_id", fields: ["manager_user_id"] }, { name: "idx_first_warehouse_archive_status", fields: ["status"] }, { name: "idx_first_warehouse_archive_code_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_base_dictionary", modelName: "BaseDictionary", fields: { ...baseFields(), dict_code: STRING(50, false), dict_name: STRING(100, false), dict_type: STRING(50, false), dict_source: STRING(50), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_base_dictionary_code", unique: true, fields: ["dict_code"] }, { name: "idx_base_dictionary_type", fields: ["dict_type"] }, { name: "idx_base_dictionary_status", fields: ["status"] }] },
  { tableName: "t_inventory_opening", modelName: "InventoryOpening", fields: { ...baseFields(), material_code: STRING(20, false), warehouse_code: STRING(20, false), opening_qty: DECIMAL(14, 4, false), unit: STRING(20), audit_status: STRING(20), remark: STRING(255) }, indexes: [{ name: "uk_inventory_opening_material_warehouse", unique: true, fields: ["material_code", "warehouse_code"] }, { name: "idx_inventory_opening_material_code_create_time", fields: ["material_code", "create_time"] }] },
  { tableName: "t_accounting_period", modelName: "AccountingPeriod", fields: { ...baseFields(), period_code: STRING(20, false), start_date: DATEONLY(false), end_date: DATEONLY(false), period_type: STRING(20, false), status: TINYINT(false, 1), remark: STRING(255) }, indexes: [{ name: "uk_accounting_period_code", unique: true, fields: ["period_code"] }, { name: "idx_accounting_period_status", fields: ["status"] }] },
  { tableName: "t_document_number_rule", modelName: "DocumentNumberRule", fields: { ...baseFields(), bill_type: STRING(30, false), rule_name: STRING(50, false), prefix: STRING(20), suffix: STRING(20), serial_length: INT(false), start_serial_no: BIGINT(false), current_serial_no: BIGINT(false), status: TINYINT(false, 1) }, indexes: [{ name: "uk_document_number_rule_bill_type", unique: true, fields: ["bill_type"] }, { name: "idx_document_number_rule_status", fields: ["status"] }] },
  { tableName: "t_procurement_order", modelName: "ProcurementOrder", fields: { ...baseFields(), order_no: STRING(20, false), purchase_mode: STRING(20), purchase_dept: STRING(20), purchase_user: STRING(20), supplier_code: STRING(20), contact_info: STRING(20), arrival_deadline: DATETIME(), total_amount: DECIMAL(14, 2), order_status: STRING(15), related_apply_no: STRING(20), remark: STRING(100) }, indexes: [{ name: "uk_procurement_order_order_no", unique: true, fields: ["order_no"] }, { name: "idx_procurement_order_status_create_time", fields: ["order_status", "create_time"] }] },
  { tableName: "t_procurement_order_detail", modelName: "ProcurementOrderDetail", fields: commonDetailFields("order_id", "purchase"), indexes: [{ name: "idx_procurement_order_detail_order_id", fields: ["order_id"] }] },
  { tableName: "t_procurement_approval", modelName: "ProcurementApproval", fields: approvalFields("order_id"), indexes: [{ name: "idx_procurement_approval_order_id", fields: ["order_id"] }] },
  { tableName: "t_procurement_print_template", modelName: "ProcurementPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_procurement_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_department_material_apply", modelName: "DepartmentMaterialApply", fields: { ...baseFields(), apply_no: STRING(20, false), apply_mode: STRING(20), apply_type: STRING(20), dept_code: STRING(20), parent_warehouse_code: STRING(20), apply_user: STRING(20), apply_time: DATETIME(), apply_status: STRING(20), total_quantity: DECIMAL(14, 4), related_history_no: STRING(20), remark: STRING(255) }, indexes: [{ name: "uk_department_material_apply_no", unique: true, fields: ["apply_no"] }, { name: "idx_department_material_apply_status_create_time", fields: ["apply_status", "create_time"] }] },
  { tableName: "t_department_material_apply_detail", modelName: "DepartmentMaterialApplyDetail", fields: commonDetailFields("apply_id", "apply"), indexes: [{ name: "idx_department_material_apply_detail_apply_id", fields: ["apply_id"] }] },
  { tableName: "t_department_apply_approval", modelName: "DepartmentApplyApproval", fields: approvalFields("apply_id"), indexes: [{ name: "idx_department_apply_approval_apply_id", fields: ["apply_id"] }] },
  { tableName: "t_department_apply_print_template", modelName: "DepartmentApplyPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_department_apply_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_inbound", modelName: "FirstWarehouseInbound", fields: { ...baseFields(), inbound_no: STRING(20, false), inbound_mode: STRING(20), purchase_dept: STRING(20), storekeeper: STRING(20), purchaser: STRING(20), supplier_code: STRING(20), receiver: STRING(20), delivery_no: STRING(50), inbound_time: DATETIME(), inbound_status: STRING(20), total_quantity: DECIMAL(14, 4), total_amount: DECIMAL(14, 2), related_purchase_no: STRING(20), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_inbound_no", unique: true, fields: ["inbound_no"] }, { name: "idx_first_warehouse_inbound_status_create_time", fields: ["inbound_status", "create_time"] }] },
  { tableName: "t_first_warehouse_inbound_detail", modelName: "FirstWarehouseInboundDetail", fields: { id: ID(), inbound_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), inbound_quantity: DECIMAL(14, 4, false), unit_price: DECIMAL(14, 2), amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_inbound_detail_inbound_id", fields: ["inbound_id"] }] },
  { tableName: "t_first_warehouse_inbound_approval", modelName: "FirstWarehouseInboundApproval", fields: approvalFields("inbound_id"), indexes: [{ name: "idx_first_warehouse_inbound_approval_inbound_id", fields: ["inbound_id"] }] },
  { tableName: "t_first_warehouse_inbound_print_template", modelName: "FirstWarehouseInboundPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_inbound_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_inventory_change_log", modelName: "InventoryChangeLog", fields: { id: ID(), material_code: STRING(20, false), change_type: STRING(20, false), change_quantity: DECIMAL(14, 4, false), change_amount: DECIMAL(14, 2), related_order_id: BIGINT(), related_order_type: STRING(30), operate_user: STRING(20), operate_time: DATETIME(false) }, indexes: [{ name: "idx_inventory_change_log_material_code_operate_time", fields: ["material_code", "operate_time"] }, { name: "idx_inventory_change_log_related_order", fields: ["related_order_type", "related_order_id"] }] },
  { tableName: "t_first_warehouse_outbound", modelName: "FirstWarehouseOutbound", fields: { ...baseFields(), outbound_no: STRING(20, false), outbound_mode: STRING(20), outbound_type: STRING(20), use_dept: STRING(20), use_user: STRING(20), warehouse_code: STRING(20), outbound_time: DATETIME(), outbound_status: STRING(20), total_quantity: DECIMAL(14, 4), total_amount: DECIMAL(14, 2), related_apply_no: STRING(20), related_inbound_no: STRING(20), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_outbound_no", unique: true, fields: ["outbound_no"] }, { name: "idx_first_warehouse_outbound_status_create_time", fields: ["outbound_status", "create_time"] }, { name: "idx_first_warehouse_outbound_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_first_warehouse_outbound_detail", modelName: "FirstWarehouseOutboundDetail", fields: { id: ID(), outbound_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), outbound_quantity: DECIMAL(14, 4, false), unit_price: DECIMAL(14, 2), amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_outbound_detail_outbound_id", fields: ["outbound_id"] }] },
  { tableName: "t_first_warehouse_outbound_approval", modelName: "FirstWarehouseOutboundApproval", fields: approvalFields("outbound_id"), indexes: [{ name: "idx_first_warehouse_outbound_approval_outbound_id", fields: ["outbound_id"] }] },
  { tableName: "t_first_warehouse_outbound_print_template", modelName: "FirstWarehouseOutboundPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_outbound_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_check_main", modelName: "FirstWarehouseCheckMain", fields: { ...baseFields(), check_no: STRING(20, false), warehouse_code: STRING(20, false), check_date: DATETIME(), checker: STRING(20), check_status: STRING(20), material_total_count: INT(), difference_total_amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_check_main_no", unique: true, fields: ["check_no"] }, { name: "idx_first_warehouse_check_main_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_first_warehouse_check_detail", modelName: "FirstWarehouseCheckDetail", fields: { id: ID(), check_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), book_quantity: DECIMAL(14, 4), book_price: DECIMAL(14, 2), book_amount: DECIMAL(14, 2), actual_quantity: DECIMAL(14, 4), actual_price: DECIMAL(14, 2), actual_amount: DECIMAL(14, 2), diff_quantity: DECIMAL(14, 4), diff_amount: DECIMAL(14, 2), check_result: STRING(20), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_check_detail_check_id", fields: ["check_id"] }] },
  { tableName: "t_first_warehouse_check_approval", modelName: "FirstWarehouseCheckApproval", fields: approvalFields("check_id"), indexes: [{ name: "idx_first_warehouse_check_approval_check_id", fields: ["check_id"] }] },
  { tableName: "t_first_warehouse_check_print_template", modelName: "FirstWarehouseCheckPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_check_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_return_main", modelName: "FirstWarehouseReturnMain", fields: { ...baseFields(), return_no: STRING(20, false), supplier_code: STRING(20), dept_code: STRING(20), warehouse_code: STRING(20), return_person: STRING(20), return_date: DATETIME(), return_status: STRING(20), total_quantity: DECIMAL(14, 4), total_amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_return_main_no", unique: true, fields: ["return_no"] }, { name: "idx_first_warehouse_return_main_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_first_warehouse_return_detail", modelName: "FirstWarehouseReturnDetail", fields: { id: ID(), return_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), return_quantity: DECIMAL(14, 4, false), return_price: DECIMAL(14, 2), return_amount: DECIMAL(14, 2), stock_quantity: DECIMAL(14, 4), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_return_detail_return_id", fields: ["return_id"] }] },
  { tableName: "t_first_warehouse_return_approval", modelName: "FirstWarehouseReturnApproval", fields: approvalFields("return_id"), indexes: [{ name: "idx_first_warehouse_return_approval_return_id", fields: ["return_id"] }] },
  { tableName: "t_first_warehouse_return_print_template", modelName: "FirstWarehouseReturnPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_return_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_return_inbound_rel", modelName: "FirstWarehouseReturnInboundRel", fields: { id: ID(), return_id: BIGINT(false), inbound_no: STRING(20, false), material_code: STRING(20, false), inbound_quantity: DECIMAL(14, 4), returned_quantity: DECIMAL(14, 4) }, indexes: [{ name: "idx_first_warehouse_return_inbound_rel_return_id", fields: ["return_id"] }, { name: "idx_first_warehouse_return_inbound_rel_inbound_no", fields: ["inbound_no"] }] },
  { tableName: "t_first_warehouse_loss_main", modelName: "FirstWarehouseLossMain", fields: { ...baseFields(), loss_no: STRING(20, false), warehouse_code: STRING(20), loss_date: DATETIME(), loss_person: STRING(20), loss_reason: STRING(255), loss_status: STRING(20), total_quantity: DECIMAL(14, 4), total_amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_loss_main_no", unique: true, fields: ["loss_no"] }, { name: "idx_first_warehouse_loss_main_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_first_warehouse_loss_detail", modelName: "FirstWarehouseLossDetail", fields: { id: ID(), loss_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), loss_quantity: DECIMAL(14, 4, false), loss_price: DECIMAL(14, 2), loss_amount: DECIMAL(14, 2), stock_quantity: DECIMAL(14, 4), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_loss_detail_loss_id", fields: ["loss_id"] }] },
  { tableName: "t_first_warehouse_loss_approval", modelName: "FirstWarehouseLossApproval", fields: approvalFields("loss_id"), indexes: [{ name: "idx_first_warehouse_loss_approval_loss_id", fields: ["loss_id"] }] },
  { tableName: "t_first_warehouse_loss_print_template", modelName: "FirstWarehouseLossPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_loss_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_loss_approval_config", modelName: "FirstWarehouseLossApprovalConfig", fields: { ...baseFields(), config_name: STRING(50, false), approval_node: STRING(50, false), node_name: STRING(50, false), approver: STRING(20, false), approval_mode: STRING(20), approval_time_limit: INT(), is_default: TINYINT(false, 0) }, indexes: [{ name: "idx_first_warehouse_loss_approval_config_default", fields: ["is_default"] }] },
  { tableName: "t_first_warehouse_overplus_main", modelName: "FirstWarehouseOverplusMain", fields: { ...baseFields(), overflow_no: STRING(20, false), warehouse_code: STRING(20), overflow_date: DATETIME(), overflow_person: STRING(20), overflow_reason: STRING(255), overflow_status: STRING(20), total_quantity: DECIMAL(14, 4), total_amount: DECIMAL(14, 2), remark: STRING(255) }, indexes: [{ name: "uk_first_warehouse_overplus_main_no", unique: true, fields: ["overflow_no"] }, { name: "idx_first_warehouse_overplus_main_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_first_warehouse_overplus_detail", modelName: "FirstWarehouseOverplusDetail", fields: { id: ID(), overflow_id: BIGINT(false), material_code: STRING(20, false), material_name: STRING(100, false), specification: STRING(100), unit: STRING(20), overflow_quantity: DECIMAL(14, 4, false), overflow_price: DECIMAL(14, 2), overflow_amount: DECIMAL(14, 2), stock_quantity: DECIMAL(14, 4), remark: STRING(255) }, indexes: [{ name: "idx_first_warehouse_overplus_detail_overflow_id", fields: ["overflow_id"] }] },
  { tableName: "t_first_warehouse_overplus_approval", modelName: "FirstWarehouseOverplusApproval", fields: approvalFields("overflow_id"), indexes: [{ name: "idx_first_warehouse_overplus_approval_overflow_id", fields: ["overflow_id"] }] },
  { tableName: "t_first_warehouse_overplus_print_template", modelName: "FirstWarehouseOverplusPrintTemplate", fields: printTemplateFields(), indexes: [{ name: "idx_first_warehouse_overplus_print_template_type", fields: ["template_type"] }] },
  { tableName: "t_first_warehouse_overplus_approval_config", modelName: "FirstWarehouseOverplusApprovalConfig", fields: { ...baseFields(), config_name: STRING(50, false), approval_node: STRING(50, false), node_name: STRING(50, false), approver: STRING(20, false), approval_mode: STRING(20), approval_time_limit: INT(), is_default: TINYINT(false, 0) }, indexes: [{ name: "idx_first_warehouse_overplus_approval_config_default", fields: ["is_default"] }] },
  { tableName: "t_warehouse_monthly_record", modelName: "WarehouseMonthlyRecord", fields: { id: ID(), warehouse_code: STRING(20, false), monthly_year: INT(false), monthly_month: INT(false), monthly_type: STRING(20, false), operate_user: STRING(20), monthly_status: STRING(20), report_url: STRING(255), remark: STRING(255), operate_time: DATETIME(false) }, indexes: [{ name: "idx_warehouse_monthly_record_warehouse_code_operate_time", fields: ["warehouse_code", "operate_time"] }] },
  { tableName: "t_stock_warning_config", modelName: "StockWarningConfig", fields: { ...baseFields(), material_code: STRING(20, false), warehouse_code: STRING(20, false), min_stock: DECIMAL(14, 4), max_stock: DECIMAL(14, 4), warning_mode: STRING(20), notify_mode: STRING(20), is_valid: TINYINT(false, 1) }, indexes: [{ name: "uk_stock_warning_config_material_warehouse", unique: true, fields: ["material_code", "warehouse_code"] }, { name: "idx_stock_warning_config_valid", fields: ["is_valid"] }] },
  { tableName: "t_stock_warning_record", modelName: "StockWarningRecord", fields: { id: ID(), config_id: BIGINT(false), material_code: STRING(20, false), warehouse_code: STRING(20, false), warning_type: STRING(20, false), current_stock_qty: DECIMAL(14, 4, false), warning_time: DATETIME(false), warning_status: STRING(20), handle_user: STRING(20), handle_time: DATETIME(), handle_remark: STRING(255) }, indexes: [{ name: "idx_stock_warning_record_config_id", fields: ["config_id"] }, { name: "idx_stock_warning_record_warning_time", fields: ["warning_time"] }] },
  { tableName: "t_system_notification", modelName: "SystemNotification", fields: { id: ID(), recipient_user_id: BIGINT(), recipient_code: STRING(50), notify_channel: STRING(20, false, "system"), notify_title: STRING(100, false), notify_content: STRING(500, false), target_type: STRING(50), target_id: BIGINT(), notify_status: STRING(20, false, "unread"), delivery_status: STRING(20, false, "delivered"), create_time: DATETIME(false), read_time: DATETIME(), delete_flag: TINYINT(false, 0) }, indexes: [{ name: "idx_system_notification_recipient_status", fields: ["recipient_user_id", "notify_status"] }, { name: "idx_system_notification_target", fields: ["target_type", "target_id"] }] },
  { tableName: "t_warehouse_check_report", modelName: "WarehouseCheckReport", fields: { id: ID(), check_scope: STRING(50), warehouse_code: STRING(20), check_type: STRING(20), check_result: STRING(20), abnormal_count: INT(), report_content: TEXT(), suggestion: STRING(255), create_user: STRING(20), create_time: DATETIME(false) }, indexes: [{ name: "idx_warehouse_check_report_warehouse_code_create_time", fields: ["warehouse_code", "create_time"] }] },
  { tableName: "t_report_print_template", modelName: "ReportPrintTemplate", fields: { id: ID(), template_name: STRING(50, false), report_type: STRING(30, false), template_content: JSON_TYPE(false), is_default: TINYINT(false, 0), create_user: STRING(20), create_time: DATETIME(false), update_time: DATETIME(false), delete_flag: TINYINT(false, 0) }, indexes: [{ name: "idx_report_print_template_report_type", fields: ["report_type"] }] },
  { tableName: "t_report_operation_log", modelName: "ReportOperationLog", fields: { id: ID(), operate_user: STRING(20), operate_time: DATETIME(false), operate_type: STRING(30, false), operate_content: STRING(500), ip_address: STRING(50), remark: STRING(255) }, indexes: [{ name: "idx_report_operation_log_operate_time", fields: ["operate_time"] }] },
  { tableName: "t_report_query_preference", modelName: "ReportQueryPreference", fields: { id: ID(), user_id: BIGINT(false), report_type: STRING(30, false), query_filters: JSON_TYPE(), update_time: DATETIME(false) }, indexes: [{ name: "uk_report_preference", unique: true, fields: ["user_id", "report_type"] }, { name: "idx_report_query_preference_user_id", fields: ["user_id"] }] }
];

const relations = [
  { source: "SysUser", relationType: "belongsTo", target: "SysOrg", foreignKey: "org_id", alias: "org" },
  { source: "SysOrg", relationType: "belongsTo", target: "SysOrg", foreignKey: "parent_id", alias: "parent" },
  { source: "SysOrg", relationType: "belongsTo", target: "SysUser", foreignKey: "leader_id", alias: "leader" },
  { source: "SysUserRole", relationType: "belongsTo", target: "SysUser", foreignKey: "user_id", alias: "user" },
  { source: "SysUserRole", relationType: "belongsTo", target: "SysRole", foreignKey: "role_id", alias: "role" },
  { source: "SysRolePerm", relationType: "belongsTo", target: "SysRole", foreignKey: "role_id", alias: "role" },
  { source: "SysRolePerm", relationType: "belongsTo", target: "SysPermission", foreignKey: "perm_id", alias: "permission" },
  { source: "MaterialCategory", relationType: "belongsTo", target: "MaterialCategory", foreignKey: "parent_id", alias: "parent" },
  { source: "MaterialArchive", relationType: "belongsTo", target: "MaterialCategory", foreignKey: "category_id", alias: "category" },
  { source: "FirstWarehouseArchive", relationType: "belongsTo", target: "SysUser", foreignKey: "manager_user_id", alias: "manager" },
  { source: "ProcurementOrderDetail", relationType: "belongsTo", target: "ProcurementOrder", foreignKey: "order_id", alias: "order" },
  { source: "ProcurementApproval", relationType: "belongsTo", target: "ProcurementOrder", foreignKey: "order_id", alias: "order" },
  { source: "DepartmentMaterialApplyDetail", relationType: "belongsTo", target: "DepartmentMaterialApply", foreignKey: "apply_id", alias: "apply" },
  { source: "DepartmentApplyApproval", relationType: "belongsTo", target: "DepartmentMaterialApply", foreignKey: "apply_id", alias: "apply" },
  { source: "FirstWarehouseInboundDetail", relationType: "belongsTo", target: "FirstWarehouseInbound", foreignKey: "inbound_id", alias: "inbound" },
  { source: "FirstWarehouseInboundApproval", relationType: "belongsTo", target: "FirstWarehouseInbound", foreignKey: "inbound_id", alias: "inbound" },
  { source: "FirstWarehouseOutboundDetail", relationType: "belongsTo", target: "FirstWarehouseOutbound", foreignKey: "outbound_id", alias: "outbound" },
  { source: "FirstWarehouseOutboundApproval", relationType: "belongsTo", target: "FirstWarehouseOutbound", foreignKey: "outbound_id", alias: "outbound" },
  { source: "FirstWarehouseCheckDetail", relationType: "belongsTo", target: "FirstWarehouseCheckMain", foreignKey: "check_id", alias: "check" },
  { source: "FirstWarehouseCheckApproval", relationType: "belongsTo", target: "FirstWarehouseCheckMain", foreignKey: "check_id", alias: "check" },
  { source: "FirstWarehouseReturnDetail", relationType: "belongsTo", target: "FirstWarehouseReturnMain", foreignKey: "return_id", alias: "returnMain" },
  { source: "FirstWarehouseReturnApproval", relationType: "belongsTo", target: "FirstWarehouseReturnMain", foreignKey: "return_id", alias: "returnMain" },
  { source: "FirstWarehouseReturnInboundRel", relationType: "belongsTo", target: "FirstWarehouseReturnMain", foreignKey: "return_id", alias: "returnMain" },
  { source: "FirstWarehouseReturnInboundRel", relationType: "belongsTo", target: "FirstWarehouseInbound", foreignKey: "inbound_no", targetKey: "inbound_no", alias: "inbound" },
  { source: "FirstWarehouseLossDetail", relationType: "belongsTo", target: "FirstWarehouseLossMain", foreignKey: "loss_id", alias: "lossMain" },
  { source: "FirstWarehouseLossApproval", relationType: "belongsTo", target: "FirstWarehouseLossMain", foreignKey: "loss_id", alias: "lossMain" },
  { source: "FirstWarehouseOverplusDetail", relationType: "belongsTo", target: "FirstWarehouseOverplusMain", foreignKey: "overflow_id", alias: "overplusMain" },
  { source: "FirstWarehouseOverplusApproval", relationType: "belongsTo", target: "FirstWarehouseOverplusMain", foreignKey: "overflow_id", alias: "overplusMain" },
  { source: "InventoryChangeLog", relationType: "belongsTo", target: "MaterialArchive", foreignKey: "material_code", targetKey: "material_code", alias: "material" },
  { source: "StockWarningConfig", relationType: "belongsTo", target: "MaterialArchive", foreignKey: "material_code", targetKey: "material_code", alias: "material" },
  { source: "StockWarningConfig", relationType: "belongsTo", target: "FirstWarehouseArchive", foreignKey: "warehouse_code", targetKey: "warehouse_code", alias: "warehouse" },
  { source: "StockWarningRecord", relationType: "belongsTo", target: "StockWarningConfig", foreignKey: "config_id", alias: "config" },
  { source: "SystemNotification", relationType: "belongsTo", target: "SysUser", foreignKey: "recipient_user_id", alias: "recipient" },
  { source: "ReportQueryPreference", relationType: "belongsTo", target: "SysUser", foreignKey: "user_id", alias: "user" }
];

const sqlForeignKeys = [
  ["t_sys_user", "org_id", "t_sys_org", "id", "fk_sys_user_org_id"],
  ["t_sys_org", "parent_id", "t_sys_org", "id", "fk_sys_org_parent_id"],
  ["t_sys_org", "leader_id", "t_sys_user", "id", "fk_sys_org_leader_id"],
  ["t_sys_permission", "parent_id", "t_sys_permission", "id", "fk_sys_permission_parent_id"],
  ["t_sys_user_role", "user_id", "t_sys_user", "id", "fk_sys_user_role_user_id"],
  ["t_sys_user_role", "role_id", "t_sys_role", "id", "fk_sys_user_role_role_id"],
  ["t_sys_role_perm", "role_id", "t_sys_role", "id", "fk_sys_role_perm_role_id"],
  ["t_sys_role_perm", "perm_id", "t_sys_permission", "id", "fk_sys_role_perm_perm_id"],
  ["t_material_category", "parent_id", "t_material_category", "id", "fk_material_category_parent_id"],
  ["t_material_archive", "category_id", "t_material_category", "id", "fk_material_archive_category_id"],
  ["t_first_warehouse_archive", "manager_user_id", "t_sys_user", "id", "fk_first_warehouse_archive_manager_user_id"],
  ["t_procurement_order_detail", "order_id", "t_procurement_order", "id", "fk_procurement_order_detail_order_id"],
  ["t_procurement_approval", "order_id", "t_procurement_order", "id", "fk_procurement_approval_order_id"],
  ["t_department_material_apply_detail", "apply_id", "t_department_material_apply", "id", "fk_department_material_apply_detail_apply_id"],
  ["t_department_apply_approval", "apply_id", "t_department_material_apply", "id", "fk_department_apply_approval_apply_id"],
  ["t_first_warehouse_inbound_detail", "inbound_id", "t_first_warehouse_inbound", "id", "fk_first_warehouse_inbound_detail_inbound_id"],
  ["t_first_warehouse_inbound_approval", "inbound_id", "t_first_warehouse_inbound", "id", "fk_first_warehouse_inbound_approval_inbound_id"],
  ["t_first_warehouse_outbound_detail", "outbound_id", "t_first_warehouse_outbound", "id", "fk_first_warehouse_outbound_detail_outbound_id"],
  ["t_first_warehouse_outbound_approval", "outbound_id", "t_first_warehouse_outbound", "id", "fk_first_warehouse_outbound_approval_outbound_id"],
  ["t_first_warehouse_check_detail", "check_id", "t_first_warehouse_check_main", "id", "fk_first_warehouse_check_detail_check_id"],
  ["t_first_warehouse_check_approval", "check_id", "t_first_warehouse_check_main", "id", "fk_first_warehouse_check_approval_check_id"],
  ["t_first_warehouse_return_detail", "return_id", "t_first_warehouse_return_main", "id", "fk_first_warehouse_return_detail_return_id"],
  ["t_first_warehouse_return_approval", "return_id", "t_first_warehouse_return_main", "id", "fk_first_warehouse_return_approval_return_id"],
  ["t_first_warehouse_return_inbound_rel", "return_id", "t_first_warehouse_return_main", "id", "fk_first_warehouse_return_inbound_rel_return_id"],
  ["t_first_warehouse_return_inbound_rel", "inbound_no", "t_first_warehouse_inbound", "inbound_no", "fk_first_warehouse_return_inbound_rel_inbound_no"],
  ["t_first_warehouse_loss_detail", "loss_id", "t_first_warehouse_loss_main", "id", "fk_first_warehouse_loss_detail_loss_id"],
  ["t_first_warehouse_loss_approval", "loss_id", "t_first_warehouse_loss_main", "id", "fk_first_warehouse_loss_approval_loss_id"],
  ["t_first_warehouse_overplus_detail", "overflow_id", "t_first_warehouse_overplus_main", "id", "fk_first_warehouse_overplus_detail_overflow_id"],
  ["t_first_warehouse_overplus_approval", "overflow_id", "t_first_warehouse_overplus_main", "id", "fk_first_warehouse_overplus_approval_overflow_id"],
  ["t_inventory_change_log", "material_code", "t_material_archive", "material_code", "fk_inventory_change_log_material_code"],
  ["t_stock_warning_config", "material_code", "t_material_archive", "material_code", "fk_stock_warning_config_material_code"],
  ["t_stock_warning_config", "warehouse_code", "t_first_warehouse_archive", "warehouse_code", "fk_stock_warning_config_warehouse_code"],
  ["t_stock_warning_record", "config_id", "t_stock_warning_config", "id", "fk_stock_warning_record_config_id"],
  ["t_system_notification", "recipient_user_id", "t_sys_user", "id", "fk_system_notification_recipient_user_id"],
  ["t_report_query_preference", "user_id", "t_sys_user", "id", "fk_report_query_preference_user_id"]
];

function escapeSqlString(value) {
  return value.replace(/'/g, "''");
}

function renderDefaultValue(field) {
  if (field.defaultValue === undefined) return "";
  if (typeof field.defaultValue === "number") return ` DEFAULT ${field.defaultValue}`;
  if (typeof field.defaultValue === "boolean") return ` DEFAULT ${field.defaultValue ? 1 : 0}`;
  return ` DEFAULT '${escapeSqlString(String(field.defaultValue))}'`;
}

function renderColumnSql(name, field) {
  const parts = [`\`${name}\``, field.type];
  if (!field.allowNull) parts.push("NOT NULL");
  if (field.autoIncrement) parts.push("AUTO_INCREMENT");
  const defaultValue = renderDefaultValue(field);
  if (defaultValue) parts.push(defaultValue.trim());
  return parts.join(" ");
}

function renderSequelizeAttribute(name, field) {
  const lines = [`  ${name}: {`, `    type: ${field.sequelize},`, `    allowNull: ${field.allowNull ? "true" : "false"},`];
  if (field.primaryKey) lines.push("    primaryKey: true,");
  if (field.autoIncrement) lines.push("    autoIncrement: true,");
  if (field.defaultValue !== undefined) lines.push(`    defaultValue: ${JSON.stringify(field.defaultValue)},`);
  lines.push("  },");
  return lines.join("\n");
}

function renderSequelizeIndex(index) {
  const parts = [];
  if (index.name) parts.push(`name: \"${index.name}\"`);
  if (index.unique) parts.push("unique: true");
  parts.push(`fields: ${JSON.stringify(index.fields)}`);
  return `        { ${parts.join(", ")} },`;
}

function generateModelFile(table) {
  const attrs = Object.entries(table.fields).map(([name, field]) => renderSequelizeAttribute(name, field)).join("\n");
  const indexes = (table.indexes || []).map(renderSequelizeIndex).join("\n");
  return `import { DataTypes } from \"sequelize\";\n\nexport default function define${table.modelName}(sequelize) {\n  return sequelize.define(\n    \"${table.modelName}\",\n    {\n${attrs}\n    },\n    {\n      tableName: \"${table.tableName}\",\n      freezeTableName: true,\n      timestamps: false,\n      indexes: [\n${indexes}\n      ],\n    }\n  );\n}\n`;
}

function generateModelsIndex() {
  const imports = tables.map((table) => `import define${table.modelName} from \"./${table.modelName}.js\";`).join("\n");
  const defines = tables.map((table) => `  models.${table.modelName} = define${table.modelName}(sequelize);`).join("\n");
  const assoc = relations
    .map(({ source, relationType, target, foreignKey, alias, targetKey }) => {
      const options = [
        `foreignKey: \"${foreignKey}\"`,
        targetKey ? `targetKey: \"${targetKey}\"` : "",
        `as: \"${alias}\"`,
      ].filter(Boolean);
      return `  models.${source}.${relationType}(models.${target}, { ${options.join(", ")} });`;
    })
    .join("\n");
  return `import { Sequelize } from \"sequelize\";\nimport { env } from \"../config/env.js\";\n${imports}\n\nexport const sequelize = new Sequelize(env.database.name, env.database.user, env.database.password, {\n  host: env.database.host,\n  port: env.database.port,\n  dialect: env.database.dialect,\n  logging: env.database.logging ? console.log : false,\n  define: { freezeTableName: true, timestamps: false },\n});\n\nexport function initModels() {\n  const models = {};\n${defines}\n  return models;\n}\n\nexport function applyAssociations(models) {\n${assoc}\n}\n\nconst models = initModels();\napplyAssociations(models);\n\nexport default models;\n`;
}

function generateSql() {
  const lines = [
    "-- Auto-generated from backend/scripts/generate-schema-assets.mjs",
    "SET NAMES utf8mb4;",
    "SET FOREIGN_KEY_CHECKS = 0;",
    "",
    "CREATE DATABASE IF NOT EXISTS `biglogistics` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
    "USE `biglogistics`;",
    "",
  ];
  [...tables].reverse().forEach((table) => lines.push(`DROP TABLE IF EXISTS \`${table.tableName}\`;`));
  lines.push("");
  tables.forEach((table) => {
    const defs = Object.entries(table.fields).map(([name, field]) => `  ${renderColumnSql(name, field)}`);
    const primaryKeys = Object.entries(table.fields).filter(([, field]) => field.primaryKey).map(([name]) => `\`${name}\``);
    if (primaryKeys.length) defs.push(`  PRIMARY KEY (${primaryKeys.join(", ")})`);
    (table.indexes || []).forEach((index) => {
      const kind = index.unique ? "UNIQUE KEY" : "KEY";
      defs.push(`  ${kind} \`${index.name}\` (${index.fields.map((field) => `\`${field}\``).join(", ")})`);
    });
    lines.push(`CREATE TABLE \`${table.tableName}\` (`);
    lines.push(defs.join(",\n"));
    lines.push(") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    lines.push("");
  });
  sqlForeignKeys.forEach(([tableName, columnName, refTable, refColumn, constraintName]) => {
    lines.push(`ALTER TABLE \`${tableName}\` ADD CONSTRAINT \`${constraintName}\` FOREIGN KEY (\`${columnName}\`) REFERENCES \`${refTable}\` (\`${refColumn}\`) ON UPDATE CASCADE ON DELETE RESTRICT;`);
  });
  lines.push("", "SET FOREIGN_KEY_CHECKS = 1;");
  return `${lines.join("\n")}\n`;
}

function ensureDir(targetPath) {
  fs.mkdirSync(targetPath, { recursive: true });
}

function writeFile(targetPath, content) {
  fs.writeFileSync(targetPath, content, "utf8");
}

ensureDir(modelsDir);
for (const table of tables) {
  writeFile(path.join(modelsDir, `${table.modelName}.js`), generateModelFile(table));
}
writeFile(path.join(modelsDir, "index.js"), generateModelsIndex());
writeFile(sqlFilePath, generateSql());
writeFile(
  path.join(modelsDir, "manifest.json"),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), tables: tables.map((table) => ({ tableName: table.tableName, modelName: table.modelName, fileName: `${table.modelName}.js` })) }, null, 2)}\n`
);

console.log(`Generated ${tables.length} model files and ${path.relative(projectRoot, sqlFilePath)}.`);
