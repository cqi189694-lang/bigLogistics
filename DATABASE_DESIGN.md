# 后勤管理系统数据库设计文档

本文档根据根目录 PRD《大后勤管理系统产品需求文档（PRD） - 研发版本.docx》整理，目标是输出一份可用于后续数据库建模、ORM 落地和接口开发的数据库设计说明。

说明：
- 本文档以 PRD 中已明确的表结构为主，并补充统一命名、关系、索引建议
- 当前文档以 MySQL 8.x 为目标数据库方言
- 所有时间字段建议使用 `datetime`
- 所有逻辑删除字段统一为 `delete_flag`

---

## 1. 设计原则

### 1.1 命名规范
- 表名：`t_` 前缀 + 业务语义，使用下划线
- 主键：统一 `id bigint`
- 创建时间：`create_time`
- 更新时间：`update_time`
- 删除标识：`delete_flag`
- 状态字段：
  - 基础启停状态：`status`
  - 业务流程状态：`*_status` 或 `biz_status`

### 1.2 通用字段建议

所有业务主表建议统一包含以下字段：

| 字段名 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| create_time | datetime | 创建时间 |
| update_time | datetime | 更新时间 |
| delete_flag | tinyint | 逻辑删除，0 未删除，1 已删除 |

所有打印模板表建议统一补充：

| 字段名 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| template_name | varchar(50) | 模板名称 |
| template_type | varchar(30) | 模板类型 |
| template_content | text / json | 模板内容 |
| is_default | tinyint | 是否默认模板 |
| create_user | varchar(20) / bigint | 创建人 |
| create_time | datetime | 创建时间 |
| update_time | datetime | 更新时间 |
| delete_flag | tinyint | 逻辑删除 |

### 1.3 索引规范建议

- 所有主表单号字段建立唯一索引
- 所有关联外键字段建立普通索引
- 高频查询字段建立组合索引，如：
  - `status + create_time`
  - `warehouse_code + create_time`
  - `material_code + create_time`

---

## 2. 模块关系总览

### 2.1 主数据
- 用户：`t_sys_user`
- 组织：`t_sys_org`
- 角色：`t_sys_role`
- 权限：`t_sys_permission`
- 企业档案：供应商/生产厂商
- 物资分类
- 物资档案
- 物资供货目录
- 库房档案
- 基础字典

### 2.2 业务单据
- 采购订单
- 科室物资申请
- 一级库入库
- 一级库出库
- 一级库盘点
- 一级库退货
- 一级库报损
- 一级库报溢

### 2.3 支撑数据
- 库存变动日志
- 月结记录
- 库存预警配置
- 库存预警记录
- 报表打印模板
- 报表操作日志
- 查询偏好

---

## 3. 用户与权限模块

### 3.1 用户表 `t_sys_user`

来源：PRD 0048-0096

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | bigint | 是 | 主键 ID |
| username | varchar(20) | 是 | 用户名，唯一 |
| password | varchar(100) | 是 | 加密密码 |
| real_name | varchar(20) | 是 | 真实姓名 |
| phone | varchar(11) | 否 | 手机号 |
| email | varchar(50) | 否 | 邮箱 |
| avatar_url | longtext | 否 | 头像图片 data URL |
| org_id | bigint | 是 | 所属组织 ID |
| status | tinyint | 是 | 0 禁用，1 启用 |
| create_time | datetime | 是 | 创建时间 |
| update_time | datetime | 是 | 更新时间 |
| delete_flag | tinyint | 是 | 删除标识 |

索引建议：
- `uk_sys_user_username (username)`
- `idx_sys_user_org_id (org_id)`
- `idx_sys_user_status (status)`

### 3.2 组织表 `t_sys_org`

来源：PRD 0097-0137

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | bigint | 是 | 主键 |
| org_code | varchar(10) | 是 | 组织编码，唯一 |
| org_name | varchar(50) | 是 | 组织名称 |
| parent_id | bigint | 否 | 父级组织 |
| leader_id | bigint | 否 | 负责人 ID |
| contact | varchar(20) | 否 | 联系方式 |
| create_time | datetime | 是 | 创建时间 |
| update_time | datetime | 是 | 更新时间 |
| delete_flag | tinyint | 是 | 删除标识 |

索引建议：
- `uk_sys_org_code (org_code)`
- `uk_sys_org_name (org_name)`
- `idx_sys_org_parent_id (parent_id)`

### 3.3 角色表 `t_sys_role`

来源：PRD 0138-0166

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | bigint | 是 | 主键 |
| role_name | varchar(30) | 是 | 角色名称，唯一 |
| role_desc | varchar(100) | 否 | 角色描述 |
| create_time | datetime | 是 | 创建时间 |
| update_time | datetime | 是 | 更新时间 |
| delete_flag | tinyint | 是 | 删除标识 |

### 3.4 权限表 `t_sys_permission`

来源：PRD 0167-0191

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | bigint | 是 | 主键 |
| perm_name | varchar(50) | 是 | 权限名称 |
| perm_code | varchar(50) | 是 | 权限编码，唯一 |
| perm_type | tinyint | 是 | 1 功能权限，2 数据权限 |
| parent_id | bigint | 否 | 父级权限 |

### 3.5 用户角色关联表 `t_sys_user_role`

来源：PRD 0192-0212

| 字段名 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | bigint | 是 | 主键 |
| user_id | bigint | 是 | 用户 ID |
| role_id | bigint | 是 | 角色 ID |
| create_time | datetime | 是 | 创建时间 |

建议唯一索引：
- `uk_sys_user_role (user_id, role_id)`

### 3.6 角色权限关联表 `t_sys_role_perm`

来源：PRD 0213+

建议字段：
- `id`
- `role_id`
- `perm_id`
- `create_time`

建议唯一索引：
- `uk_sys_role_perm (role_id, perm_id)`

### 3.7 系统操作日志表 `t_sys_operation_log`

来源：PRD 0021、0037

建议字段：

| 字段名 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| operate_user | varchar(20) / bigint | 操作人 |
| operate_type | varchar(30) | 操作类型 |
| target_type | varchar(30) | 目标对象类型 |
| target_id | bigint | 目标对象 ID |
| operate_content | varchar(500) | 操作内容 |
| ip_address | varchar(50) | IP 地址 |
| operate_time | datetime | 操作时间 |

---

## 4. 基础字典与主数据模块

> PRD 对 2.x 模块分别给了表结构方向，文档中部分章节在当前抽取文本里未完整展开字段。这里按 PRD 语义整理出推荐版。

### 4.1 企业档案表 `t_enterprise_archive`

覆盖：供应商 / 生产厂商

建议字段：
- `id`
- `enterprise_code`
- `enterprise_name`
- `enterprise_type`（supplier / manufacturer）
- `org_code`
- `legal_person`
- `tax_code`
- `contact_person`
- `contact_phone`
- `contact_address`
- `address`
- `bank_info`
- `supply_scope`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.2 物资分类表 `t_material_category`

建议字段：
- `id`
- `category_code`
- `category_name`
- `parent_id`
- `category_level`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.3 物资档案表 `t_material_archive`

建议字段：
- `id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `package_unit`
- `package_description`
- `brand`
- `category_id`
- `reference_price`
- `manufacturer_code`
- `supplier_code`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.4 物资供货目录表 `t_material_supplier_catalog`

建议字段：
- `id`
- `material_code`
- `supplier_code`
- `supply_mode`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.5 一级库房档案表 `t_first_warehouse_archive`

参考 PRD 0628-0675、2864、2897+

建议字段：
- `id`
- `warehouse_code`
- `warehouse_name`
- `warehouse_level`
- `monthly_settle_mode`
- `inbound_mode`
- `manager_user_id`
- `warehouse_status`（正常 / 暂封 / 预月结 / 已月结）
- `last_monthly_time`
- `seal_start_time`
- `seal_end_time`
- `receive_confirm_flag`
- `monthly_auth_flag`
- `unfinished_restrict_flag`
- `user_permission_flag`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.6 基础字典表 `t_base_dictionary`

覆盖：
- 计量单位
- 业务单据类型
- 地区字典
- 付款方式
- 请领类型
- 入库方式
- 企业类型
- 中标方式

建议字段：
- `id`
- `dict_code`
- `dict_name`
- `dict_type`
- `dict_source`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.7 库存期初表 `t_inventory_opening`

参考 PRD 0807+

建议字段：
- `id`
- `material_code`
- `warehouse_code`
- `opening_qty`
- `unit`
- `audit_status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.8 会计期间表 `t_accounting_period`

建议字段：
- `id`
- `period_code`
- `start_date`
- `end_date`
- `period_type`
- `status`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 4.9 单据号规则表 `t_document_number_rule`

参考 PRD 0809

建议字段：
- `id`
- `bill_type`
- `rule_name`
- `prefix`：varchar(20)，单据号前缀；业务录入限制 10 位以内，仅支持字母、数字、符号
- `suffix`：varchar(20)，单据号后缀；业务录入限制 10 位以内，仅支持字母、数字、符号
- `serial_length`：int，流水号长度，1-10，默认 6
- `start_serial_no`：bigint，起始流水号，默认 1
- `current_serial_no`：bigint，当前流水号，按流水号长度补零展示
- `status`
- `create_time`
- `update_time`
- `delete_flag`

---

## 5. 采购管理模块

### 5.1 采购订单主表 `t_procurement_order`

来源：PRD 0982+

| 字段名 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| order_no | varchar(20) | 采购订单编号，唯一 |
| purchase_mode | varchar(20) | 自制 / 参照请领 |
| purchase_dept | varchar(20) | 采购科室 |
| purchase_user | varchar(20) | 采购人员 |
| supplier_code | varchar(20) | 供应商编码 |
| contact_info | varchar(20) | 联系方式 |
| arrival_deadline | datetime | 到货期限 |
| total_amount | decimal(12,2) | 采购总金额 |
| order_status | varchar(15) | 草稿/未审核/审核中/已审核/驳回/已取消 |
| related_apply_no | varchar(20) | 关联请领单号 |
| remark | varchar(100) | 备注 |
| create_time | datetime | 创建时间 |
| update_time | datetime | 更新时间 |
| delete_flag | tinyint | 逻辑删除 |

### 5.2 采购订单明细表 `t_procurement_order_detail`

来源：PRD 1031+

建议字段：
- `id`
- `order_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `purchase_quantity`
- `unit_price`
- `amount`
- `remark`

### 5.3 采购订单审批表 `t_procurement_approval`

来源：PRD 1072+

建议字段：
- `id`
- `order_id`
- `approval_node`
- `approver`
- `approval_result`
- `reject_reason`
- `approval_time`

### 5.4 采购订单打印模板表 `t_procurement_print_template`

来源：PRD 1106+

---

## 6. 科室物资申请模块

### 6.1 申请主表 `t_department_material_apply`

来源：PRD 1198+

建议字段：
- `id`
- `apply_no`
- `apply_mode`
- `apply_type`
- `dept_code`
- `parent_warehouse_code`
- `apply_user`
- `apply_time`
- `apply_status`
- `total_quantity`
- `related_history_no`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 6.2 申请明细表 `t_department_material_apply_detail`

来源：PRD 1247+

建议字段：
- `id`
- `apply_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `apply_quantity`
- `unit_price`
- `amount`
- `remark`

### 6.3 申请审批表 `t_department_apply_approval`

来源：PRD 1284+

### 6.4 申请打印模板表 `t_department_apply_print_template`

来源：PRD 1318+

---

## 7. 一级库入库模块

### 7.1 入库主表 `t_first_warehouse_inbound`

来源：PRD 1401+

建议字段：
- `id`
- `inbound_no`
- `inbound_mode`
- `purchase_dept`
- `storekeeper`
- `purchaser`
- `supplier_code`
- `warehouse_code`
- `receiver`
- `delivery_no`
- `inbound_time`
- `inbound_status`
- `total_quantity`
- `total_amount`
- `related_purchase_no`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 7.2 入库明细表 `t_first_warehouse_inbound_detail`

来源：PRD 1462+

### 7.3 入库审批表 `t_first_warehouse_inbound_approval`

来源：PRD 1507+

### 7.4 入库打印模板表 `t_first_warehouse_inbound_print_template`

来源：PRD 1541+

### 7.5 库存变动日志表 `t_inventory_change_log`

来源：PRD 1570+

建议字段：
- `id`
- `material_code`
- `change_type`（入库 / 出库 / 退货 / 报损 / 报溢 / 盘点调整）
- `change_quantity`
- `change_amount`
- `related_order_id`
- `related_order_type`
- `operate_user`
- `operate_time`

---

## 8. 一级库出库模块

### 8.1 出库主表 `t_first_warehouse_outbound`

来源：PRD 1671+

建议字段：
- `id`
- `outbound_no`
- `outbound_mode`
- `outbound_type`
- `use_dept`
- `use_user`
- `warehouse_code`
- `outbound_time`
- `outbound_status`
- `total_quantity`
- `total_amount`
- `related_apply_no`
- `related_inbound_no`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 8.2 出库明细表 `t_first_warehouse_outbound_detail`

来源：PRD 1728+

### 8.3 出库审批表 `t_first_warehouse_outbound_approval`

来源：PRD 1773+

### 8.4 出库打印模板表 `t_first_warehouse_outbound_print_template`

来源：PRD 1807+

---

## 9. 一级库盘点模块

### 9.1 盘点主表 `t_first_warehouse_check_main`

来源：PRD 1890+

建议字段：
- `id`
- `check_no`
- `warehouse_code`
- `check_date`
- `checker`
- `check_status`
- `material_total_count`
- `difference_total_amount`
- `remark`
- `create_time`
- `update_time`
- `delete_flag`

### 9.2 盘点明细表 `t_first_warehouse_check_detail`

来源：PRD 1935+

建议字段：
- `id`
- `check_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `book_quantity`
- `book_price`
- `book_amount`
- `actual_quantity`
- `actual_price`
- `actual_amount`
- `diff_quantity`
- `diff_amount`
- `check_result`
- `remark`

### 9.3 盘点审批表 `t_first_warehouse_check_approval`

来源：PRD 2004+

### 9.4 盘点打印模板表 `t_first_warehouse_check_print_template`

来源：PRD 2038+

---

## 10. 一级库退货模块

### 10.1 退货主表 `t_first_warehouse_return_main`

来源：PRD 2124+

核心字段：
- `return_no`
- `supplier_code`
- `dept_code`
- `warehouse_code`
- `return_person`
- `return_date`
- `return_status`
- `total_quantity`
- `total_amount`
- `remark`

### 10.2 退货明细表 `t_first_warehouse_return_detail`

来源：PRD 2177+

核心字段：
- `return_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `return_quantity`
- `return_price`
- `return_amount`
- `stock_quantity`
- `remark`

### 10.3 退货审批表 `t_first_warehouse_return_approval`

来源：PRD 2226+

### 10.4 退货打印模板表 `t_first_warehouse_return_print_template`

来源：PRD 2260+

### 10.5 退货入库关联表 `t_first_warehouse_return_inbound_rel`

来源：PRD 2289+

建议字段：
- `id`
- `return_id`
- `inbound_no`
- `material_code`
- `inbound_quantity`
- `returned_quantity`

---

## 11. 一级库报损模块

### 11.1 报损主表 `t_first_warehouse_loss_main`

来源：PRD 2375+

核心字段：
- `loss_no`
- `warehouse_code`
- `loss_date`
- `loss_person`
- `loss_reason`
- `loss_status`
- `total_quantity`
- `total_amount`
- `remark`

### 11.2 报损明细表 `t_first_warehouse_loss_detail`

来源：PRD 2424+

核心字段：
- `loss_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `loss_quantity`
- `loss_price`
- `loss_amount`
- `stock_quantity`
- `remark`

### 11.3 报损审批表 `t_first_warehouse_loss_approval`

来源：PRD 2473+

### 11.4 报损打印模板表 `t_first_warehouse_loss_print_template`

来源：PRD 2507+

### 11.5 报损审批配置表 `t_first_warehouse_loss_approval_config`

来源：PRD 2536+

建议字段：
- `id`
- `config_name`
- `approval_node`
- `node_name`
- `approver`
- `approval_mode`
- `approval_time_limit`
- `is_default`

---

## 12. 一级库报溢模块

### 12.1 报溢主表 `t_first_warehouse_overplus_main`

来源：PRD 2631+

核心字段：
- `overflow_no`
- `warehouse_code`
- `overflow_date`
- `overflow_person`
- `overflow_reason`
- `overflow_status`
- `total_quantity`
- `total_amount`
- `remark`

### 12.2 报溢明细表 `t_first_warehouse_overplus_detail`

来源：PRD 2680+

核心字段：
- `overflow_id`
- `material_code`
- `material_name`
- `specification`
- `unit`
- `overflow_quantity`
- `overflow_price`
- `overflow_amount`
- `stock_quantity`
- `remark`

### 12.3 报溢审批表 `t_first_warehouse_overplus_approval`

来源：PRD 2729+

### 12.4 报溢打印模板表 `t_first_warehouse_overplus_print_template`

来源：PRD 2763+

### 12.5 报溢审批配置表 `t_first_warehouse_overplus_approval_config`

来源：PRD 2792+

---

## 13. 库房管理（月结 / 预警 / 核查）

### 13.1 库房月结记录表 `t_warehouse_monthly_record`

来源：PRD 2926+

建议字段：
- `id`
- `warehouse_code`
- `monthly_year`
- `monthly_month`
- `monthly_type`（预月结 / 月结 / 反月结）
- `operate_user`
- `monthly_status`（成功 / 失败 / 已取消）
- `report_url`
- `remark`
- `operate_time`

### 13.2 库存预警配置表 `t_stock_warning_config`

来源：PRD 2971+

核心字段：
- `id`
- `material_code`
- `warehouse_code`
- `min_stock`
- `max_stock`
- `warning_mode`
- `notify_mode`
- `is_valid`
- `create_time`
- `update_time`
- `delete_flag`

### 13.3 库存预警记录表 `t_stock_warning_record`

来源：PRD 3012+

核心字段：
- `id`
- `config_id`
- `material_code`
- `warehouse_code`
- `warning_type`
- `current_stock_qty`
- `warning_time`
- `warning_status`
- `handle_user`
- `handle_time`
- `handle_remark`

### 13.4 系统通知表 `t_system_notification`

来源：库存预警与系统消息通道补齐

核心字段：
- `id`
- `recipient_user_id`
- `recipient_code`
- `notify_channel`（system / sms）
- `notify_title`
- `notify_content`
- `target_type`
- `target_id`
- `notify_status`（unread / read）
- `delivery_status`（delivered / pending_gateway / failed）
- `create_time`
- `read_time`
- `delete_flag`

### 13.5 核查报告表 `t_warehouse_check_report`

来源：PRD 2864、2872

建议字段：
- `id`
- `check_scope`
- `warehouse_code`
- `check_type`
- `check_result`
- `abnormal_count`
- `report_content`
- `suggestion`
- `create_user`
- `create_time`

---

## 14. 报表管理

### 14.1 报表打印模板表 `t_report_print_template`

来源：PRD 3100+

建议字段：
- `id`
- `template_name`
- `report_type`
- `template_content`
- `is_default`
- `create_user`
- `create_time`
- `update_time`
- `delete_flag`

### 14.2 报表操作日志表 `t_report_operation_log`

来源：PRD 3141+

核心字段：
- `id`
- `operate_user`
- `operate_time`
- `operate_type`（查询 / 导出 / 打印 / 模板设计 / 模板编辑 / 模板删除 / 设置默认模板）
- `operate_content`（text，用于保存完整打印范围、模板、筛选条件等日志详情）
- `ip_address`
- `remark`

### 14.3 报表查询偏好表 `t_report_query_preference`

来源：PRD 3086

建议字段：
- `id`
- `user_id`
- `report_type`
- `query_filters`
- `update_time`

建议唯一索引：
- `uk_report_preference (user_id, report_type)`

---

## 15. 关键外键关系

### 15.1 权限与组织
- `t_sys_user.org_id -> t_sys_org.id`
- `t_sys_org.parent_id -> t_sys_org.id`
- `t_sys_org.leader_id -> t_sys_user.id`
- `t_sys_user_role.user_id -> t_sys_user.id`
- `t_sys_user_role.role_id -> t_sys_role.id`
- `t_sys_role_perm.role_id -> t_sys_role.id`
- `t_sys_role_perm.perm_id -> t_sys_permission.id`

### 15.2 业务单据
- 明细表 `*_id -> 主表.id`
- 审批表 `*_id -> 主表.id`
- 模板表按模块逻辑关联对应主业务对象
- 退货关联表：
  - `return_id -> t_first_warehouse_return_main.id`
  - `inbound_no -> t_first_warehouse_inbound.inbound_no`

### 15.3 库存与预警
- `t_inventory_change_log.material_code -> t_material_archive.material_code`
- `t_stock_warning_config.material_code -> t_material_archive.material_code`
- `t_stock_warning_config.warehouse_code -> t_first_warehouse_archive.warehouse_code`
- `t_stock_warning_record.config_id -> t_stock_warning_config.id`

---

## 16. 建议的实施顺序

### 第一阶段
- 用户、组织、角色、权限、日志
- 企业档案、物资分类、物资档案、库房档案、基础字典

### 第二阶段
- 采购、申请、入库、出库
- 库存变动日志

### 第三阶段
- 盘点、退货、报损、报溢
- 月结、预警、核查

### 第四阶段
- 报表模板、报表日志、查询偏好

---

## 17. 当前项目状态说明

截至当前代码版本：
- 本文档中的表结构**尚未正式落地为 ORM 模型**
- 当前项目主要仍基于 JSON 存储和 service/repository 结构运行
- 本文档可作为下一步：
  - 数据库建表 SQL
  - Prisma / Sequelize / TypeORM 模型定义
  - 迁移脚本
  的基础文档

---

## 18. 建议的后续输出

如果继续推进，建议下一步生成以下文件：

1. `DATABASE_SQL.sql`
2. `ER_DIAGRAM.md`
3. `Prisma schema.prisma` 或 `Sequelize models`
4. `字段字典.xlsx / markdown`
