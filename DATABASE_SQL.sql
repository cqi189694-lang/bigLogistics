-- Auto-generated from backend/scripts/generate-schema-assets.mjs
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `biglogistics` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `biglogistics`;

DROP TABLE IF EXISTS `t_report_query_preference`;
DROP TABLE IF EXISTS `t_report_operation_log`;
DROP TABLE IF EXISTS `t_report_print_template`;
DROP TABLE IF EXISTS `t_warehouse_check_report`;
DROP TABLE IF EXISTS `t_stock_warning_record`;
DROP TABLE IF EXISTS `t_stock_warning_config`;
DROP TABLE IF EXISTS `t_warehouse_monthly_record`;
DROP TABLE IF EXISTS `t_first_warehouse_overplus_approval_config`;
DROP TABLE IF EXISTS `t_first_warehouse_overplus_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_overplus_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_overplus_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_overplus_main`;
DROP TABLE IF EXISTS `t_first_warehouse_loss_approval_config`;
DROP TABLE IF EXISTS `t_first_warehouse_loss_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_loss_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_loss_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_loss_main`;
DROP TABLE IF EXISTS `t_first_warehouse_return_inbound_rel`;
DROP TABLE IF EXISTS `t_first_warehouse_return_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_return_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_return_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_return_main`;
DROP TABLE IF EXISTS `t_first_warehouse_check_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_check_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_check_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_check_main`;
DROP TABLE IF EXISTS `t_first_warehouse_outbound_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_outbound_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_outbound_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_outbound`;
DROP TABLE IF EXISTS `t_inventory_change_log`;
DROP TABLE IF EXISTS `t_first_warehouse_inbound_print_template`;
DROP TABLE IF EXISTS `t_first_warehouse_inbound_approval`;
DROP TABLE IF EXISTS `t_first_warehouse_inbound_detail`;
DROP TABLE IF EXISTS `t_first_warehouse_inbound`;
DROP TABLE IF EXISTS `t_department_apply_print_template`;
DROP TABLE IF EXISTS `t_department_apply_approval`;
DROP TABLE IF EXISTS `t_department_material_apply_detail`;
DROP TABLE IF EXISTS `t_department_material_apply`;
DROP TABLE IF EXISTS `t_procurement_print_template`;
DROP TABLE IF EXISTS `t_procurement_approval`;
DROP TABLE IF EXISTS `t_procurement_order_detail`;
DROP TABLE IF EXISTS `t_procurement_order`;
DROP TABLE IF EXISTS `t_document_number_rule`;
DROP TABLE IF EXISTS `t_accounting_period`;
DROP TABLE IF EXISTS `t_inventory_opening`;
DROP TABLE IF EXISTS `t_base_dictionary`;
DROP TABLE IF EXISTS `t_first_warehouse_archive`;
DROP TABLE IF EXISTS `t_material_supplier_catalog`;
DROP TABLE IF EXISTS `t_material_archive`;
DROP TABLE IF EXISTS `t_material_category`;
DROP TABLE IF EXISTS `t_enterprise_archive`;
DROP TABLE IF EXISTS `t_sys_operation_log`;
DROP TABLE IF EXISTS `t_sys_role_perm`;
DROP TABLE IF EXISTS `t_sys_user_role`;
DROP TABLE IF EXISTS `t_sys_permission`;
DROP TABLE IF EXISTS `t_sys_role`;
DROP TABLE IF EXISTS `t_sys_user`;
DROP TABLE IF EXISTS `t_sys_org`;

CREATE TABLE `t_sys_org` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `org_code` VARCHAR(10) NOT NULL,
  `org_name` VARCHAR(50) NOT NULL,
  `parent_id` BIGINT,
  `leader_id` BIGINT,
  `contact` VARCHAR(20),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_org_code` (`org_code`),
  UNIQUE KEY `uk_sys_org_name` (`org_name`),
  KEY `idx_sys_org_parent_id` (`parent_id`),
  KEY `idx_sys_org_leader_id` (`leader_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_user` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `username` VARCHAR(20) NOT NULL,
  `password` VARCHAR(100) NOT NULL,
  `real_name` VARCHAR(20) NOT NULL,
  `phone` VARCHAR(11),
  `email` VARCHAR(50),
  `avatar_url` LONGTEXT,
  `org_id` BIGINT NOT NULL,
  `status` TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_user_username` (`username`),
  KEY `idx_sys_user_org_id` (`org_id`),
  KEY `idx_sys_user_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_role` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `role_name` VARCHAR(30) NOT NULL,
  `role_desc` VARCHAR(100),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_role_name` (`role_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_permission` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `perm_name` VARCHAR(50) NOT NULL,
  `perm_code` VARCHAR(50) NOT NULL,
  `perm_type` TINYINT NOT NULL,
  `parent_id` BIGINT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_permission_code` (`perm_code`),
  KEY `idx_sys_permission_parent_id` (`parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_user_role` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `role_id` BIGINT NOT NULL,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_user_role` (`user_id`, `role_id`),
  KEY `idx_sys_user_role_user_id` (`user_id`),
  KEY `idx_sys_user_role_role_id` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_role_perm` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `role_id` BIGINT NOT NULL,
  `perm_id` BIGINT NOT NULL,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sys_role_perm` (`role_id`, `perm_id`),
  KEY `idx_sys_role_perm_role_id` (`role_id`),
  KEY `idx_sys_role_perm_perm_id` (`perm_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_sys_operation_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `operate_user` VARCHAR(20),
  `operate_type` VARCHAR(30) NOT NULL,
  `target_type` VARCHAR(30),
  `target_id` BIGINT,
  `operate_content` VARCHAR(500) NOT NULL,
  `ip_address` VARCHAR(50),
  `operate_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sys_operation_log_operate_time` (`operate_time`),
  KEY `idx_sys_operation_log_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_enterprise_archive` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `enterprise_code` VARCHAR(20) NOT NULL,
  `enterprise_name` VARCHAR(100) NOT NULL,
  `enterprise_type` VARCHAR(20) NOT NULL,
  `org_code` VARCHAR(18),
  `legal_person` VARCHAR(20),
  `tax_code` VARCHAR(20),
  `contact_person` VARCHAR(50),
  `contact_phone` VARCHAR(20),
  `contact_address` VARCHAR(100),
  `address` VARCHAR(255),
  `bank_info` VARCHAR(80),
  `supply_scope` TEXT,
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_enterprise_archive_code` (`enterprise_code`),
  KEY `idx_enterprise_archive_type` (`enterprise_type`),
  KEY `idx_enterprise_archive_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_material_category` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `category_code` VARCHAR(20) NOT NULL,
  `category_name` VARCHAR(100) NOT NULL,
  `parent_id` BIGINT,
  `category_level` INT,
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_material_category_code` (`category_code`),
  KEY `idx_material_category_parent_id` (`parent_id`),
  KEY `idx_material_category_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_material_archive` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `package_unit` VARCHAR(20),
  `package_description` VARCHAR(255),
  `brand` VARCHAR(50),
  `category_id` BIGINT,
  `reference_price` DECIMAL(14,2),
  `manufacturer_code` VARCHAR(20),
  `supplier_code` VARCHAR(20),
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_material_archive_code` (`material_code`),
  KEY `idx_material_archive_category_id` (`category_id`),
  KEY `idx_material_archive_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_material_supplier_catalog` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `material_code` VARCHAR(20) NOT NULL,
  `supplier_code` VARCHAR(20) NOT NULL,
  `supply_mode` VARCHAR(30),
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_material_supplier_catalog` (`material_code`, `supplier_code`),
  KEY `idx_material_supplier_catalog_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_archive` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `warehouse_name` VARCHAR(100) NOT NULL,
  `warehouse_level` VARCHAR(20),
  `monthly_settle_mode` VARCHAR(20),
  `inbound_mode` VARCHAR(20),
  `manager_user_id` BIGINT,
  `warehouse_status` VARCHAR(20),
  `last_monthly_time` DATETIME,
  `seal_start_time` DATETIME,
  `seal_end_time` DATETIME,
  `receive_confirm_flag` TINYINT NOT NULL DEFAULT 0,
  `monthly_auth_flag` TINYINT NOT NULL DEFAULT 0,
  `unfinished_restrict_flag` TINYINT NOT NULL DEFAULT 0,
  `user_permission_flag` TINYINT NOT NULL DEFAULT 0,
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_archive_code` (`warehouse_code`),
  KEY `idx_first_warehouse_archive_manager_user_id` (`manager_user_id`),
  KEY `idx_first_warehouse_archive_status` (`status`),
  KEY `idx_first_warehouse_archive_code_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_base_dictionary` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `dict_code` VARCHAR(50) NOT NULL,
  `dict_name` VARCHAR(100) NOT NULL,
  `dict_type` VARCHAR(50) NOT NULL,
  `dict_source` VARCHAR(50),
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_base_dictionary_code` (`dict_code`),
  KEY `idx_base_dictionary_type` (`dict_type`),
  KEY `idx_base_dictionary_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_inventory_opening` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `material_code` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `opening_qty` DECIMAL(14,4) NOT NULL,
  `unit` VARCHAR(20),
  `audit_status` VARCHAR(20),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_inventory_opening_material_warehouse` (`material_code`, `warehouse_code`),
  KEY `idx_inventory_opening_material_code_create_time` (`material_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_accounting_period` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `period_code` VARCHAR(20) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `period_type` VARCHAR(20) NOT NULL,
  `status` TINYINT NOT NULL DEFAULT 1,
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_accounting_period_code` (`period_code`),
  KEY `idx_accounting_period_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_document_number_rule` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `bill_type` VARCHAR(30) NOT NULL,
  `rule_name` VARCHAR(50) NOT NULL,
  `prefix` VARCHAR(20),
  `suffix` VARCHAR(20),
  `serial_length` INT NOT NULL DEFAULT 6,
  `start_serial_no` BIGINT NOT NULL DEFAULT 1,
  `current_serial_no` BIGINT NOT NULL DEFAULT 1,
  `status` TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_document_number_rule_bill_type` (`bill_type`),
  KEY `idx_document_number_rule_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_procurement_order` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `order_no` VARCHAR(20) NOT NULL,
  `purchase_mode` VARCHAR(20),
  `purchase_dept` VARCHAR(20),
  `purchase_user` VARCHAR(20),
  `supplier_code` VARCHAR(20),
  `contact_info` VARCHAR(20),
  `arrival_deadline` DATETIME,
  `total_amount` DECIMAL(14,2),
  `order_status` VARCHAR(15),
  `related_apply_no` VARCHAR(20),
  `remark` VARCHAR(100),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_procurement_order_order_no` (`order_no`),
  KEY `idx_procurement_order_status_create_time` (`order_status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_procurement_order_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `purchase_quantity` DECIMAL(14,4) NOT NULL,
  `unit_price` DECIMAL(14,2),
  `amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_procurement_order_detail_order_id` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_procurement_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_procurement_approval_order_id` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_procurement_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_procurement_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_department_material_apply` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `apply_no` VARCHAR(20) NOT NULL,
  `apply_mode` VARCHAR(20),
  `apply_type` VARCHAR(20),
  `dept_code` VARCHAR(20),
  `parent_warehouse_code` VARCHAR(20),
  `apply_user` VARCHAR(20),
  `apply_time` DATETIME,
  `apply_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `related_history_no` VARCHAR(20),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_department_material_apply_no` (`apply_no`),
  KEY `idx_department_material_apply_status_create_time` (`apply_status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_department_material_apply_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `apply_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `apply_quantity` DECIMAL(14,4) NOT NULL,
  `unit_price` DECIMAL(14,2),
  `amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_department_material_apply_detail_apply_id` (`apply_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_department_apply_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `apply_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_department_apply_approval_apply_id` (`apply_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_department_apply_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_department_apply_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_inbound` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `inbound_no` VARCHAR(20) NOT NULL,
  `inbound_mode` VARCHAR(20),
  `purchase_dept` VARCHAR(20),
  `storekeeper` VARCHAR(20),
  `purchaser` VARCHAR(20),
  `supplier_code` VARCHAR(20),
  `receiver` VARCHAR(20),
  `delivery_no` VARCHAR(50),
  `inbound_time` DATETIME,
  `inbound_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `total_amount` DECIMAL(14,2),
  `related_purchase_no` VARCHAR(20),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_inbound_no` (`inbound_no`),
  KEY `idx_first_warehouse_inbound_status_create_time` (`inbound_status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_inbound_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `inbound_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `inbound_quantity` DECIMAL(14,4) NOT NULL,
  `unit_price` DECIMAL(14,2),
  `amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_inbound_detail_inbound_id` (`inbound_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_inbound_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `inbound_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_inbound_approval_inbound_id` (`inbound_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_inbound_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_inbound_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_inventory_change_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `material_code` VARCHAR(20) NOT NULL,
  `change_type` VARCHAR(20) NOT NULL,
  `change_quantity` DECIMAL(14,4) NOT NULL,
  `change_amount` DECIMAL(14,2),
  `related_order_id` BIGINT,
  `related_order_type` VARCHAR(30),
  `operate_user` VARCHAR(20),
  `operate_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_inventory_change_log_material_code_operate_time` (`material_code`, `operate_time`),
  KEY `idx_inventory_change_log_related_order` (`related_order_type`, `related_order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_outbound` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `outbound_no` VARCHAR(20) NOT NULL,
  `outbound_mode` VARCHAR(20),
  `outbound_type` VARCHAR(20),
  `use_dept` VARCHAR(20),
  `use_user` VARCHAR(20),
  `warehouse_code` VARCHAR(20),
  `outbound_time` DATETIME,
  `outbound_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `total_amount` DECIMAL(14,2),
  `related_apply_no` VARCHAR(20),
  `related_inbound_no` VARCHAR(20),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_outbound_no` (`outbound_no`),
  KEY `idx_first_warehouse_outbound_status_create_time` (`outbound_status`, `create_time`),
  KEY `idx_first_warehouse_outbound_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_outbound_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `outbound_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `outbound_quantity` DECIMAL(14,4) NOT NULL,
  `unit_price` DECIMAL(14,2),
  `amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_outbound_detail_outbound_id` (`outbound_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_outbound_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `outbound_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_outbound_approval_outbound_id` (`outbound_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_outbound_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_outbound_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_check_main` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `check_no` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `check_date` DATETIME,
  `checker` VARCHAR(20),
  `check_status` VARCHAR(20),
  `material_total_count` INT,
  `difference_total_amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_check_main_no` (`check_no`),
  KEY `idx_first_warehouse_check_main_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_check_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `check_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `book_quantity` DECIMAL(14,4),
  `book_price` DECIMAL(14,2),
  `book_amount` DECIMAL(14,2),
  `actual_quantity` DECIMAL(14,4),
  `actual_price` DECIMAL(14,2),
  `actual_amount` DECIMAL(14,2),
  `diff_quantity` DECIMAL(14,4),
  `diff_amount` DECIMAL(14,2),
  `check_result` VARCHAR(20),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_check_detail_check_id` (`check_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_check_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `check_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_check_approval_check_id` (`check_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_check_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_check_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_return_main` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `return_no` VARCHAR(20) NOT NULL,
  `supplier_code` VARCHAR(20),
  `dept_code` VARCHAR(20),
  `warehouse_code` VARCHAR(20),
  `return_person` VARCHAR(20),
  `return_date` DATETIME,
  `return_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `total_amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_return_main_no` (`return_no`),
  KEY `idx_first_warehouse_return_main_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_return_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `return_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `return_quantity` DECIMAL(14,4) NOT NULL,
  `return_price` DECIMAL(14,2),
  `return_amount` DECIMAL(14,2),
  `stock_quantity` DECIMAL(14,4),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_return_detail_return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_return_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `return_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_return_approval_return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_return_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_return_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_return_inbound_rel` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `return_id` BIGINT NOT NULL,
  `inbound_no` VARCHAR(20) NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `inbound_quantity` DECIMAL(14,4),
  `returned_quantity` DECIMAL(14,4),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_return_inbound_rel_return_id` (`return_id`),
  KEY `idx_first_warehouse_return_inbound_rel_inbound_no` (`inbound_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_loss_main` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `loss_no` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20),
  `loss_date` DATETIME,
  `loss_person` VARCHAR(20),
  `loss_reason` VARCHAR(255),
  `loss_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `total_amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_loss_main_no` (`loss_no`),
  KEY `idx_first_warehouse_loss_main_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_loss_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `loss_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `loss_quantity` DECIMAL(14,4) NOT NULL,
  `loss_price` DECIMAL(14,2),
  `loss_amount` DECIMAL(14,2),
  `stock_quantity` DECIMAL(14,4),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_loss_detail_loss_id` (`loss_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_loss_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `loss_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_loss_approval_loss_id` (`loss_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_loss_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_loss_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_loss_approval_config` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `config_name` VARCHAR(50) NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `node_name` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_mode` VARCHAR(20),
  `approval_time_limit` INT,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_loss_approval_config_default` (`is_default`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_overplus_main` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `overflow_no` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20),
  `overflow_date` DATETIME,
  `overflow_person` VARCHAR(20),
  `overflow_reason` VARCHAR(255),
  `overflow_status` VARCHAR(20),
  `total_quantity` DECIMAL(14,4),
  `total_amount` DECIMAL(14,2),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_first_warehouse_overplus_main_no` (`overflow_no`),
  KEY `idx_first_warehouse_overplus_main_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_overplus_detail` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `overflow_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `material_name` VARCHAR(100) NOT NULL,
  `specification` VARCHAR(100),
  `unit` VARCHAR(20),
  `overflow_quantity` DECIMAL(14,4) NOT NULL,
  `overflow_price` DECIMAL(14,2),
  `overflow_amount` DECIMAL(14,2),
  `stock_quantity` DECIMAL(14,4),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_overplus_detail_overflow_id` (`overflow_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_overplus_approval` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `overflow_id` BIGINT NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_result` VARCHAR(20) NOT NULL,
  `reject_reason` VARCHAR(255),
  `approval_time` DATETIME,
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_overplus_approval_overflow_id` (`overflow_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_overplus_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `template_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_overplus_print_template_type` (`template_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_first_warehouse_overplus_approval_config` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `config_name` VARCHAR(50) NOT NULL,
  `approval_node` VARCHAR(50) NOT NULL,
  `node_name` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(20) NOT NULL,
  `approval_mode` VARCHAR(20),
  `approval_time_limit` INT,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_first_warehouse_overplus_approval_config_default` (`is_default`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_warehouse_monthly_record` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `monthly_year` INT NOT NULL,
  `monthly_month` INT NOT NULL,
  `monthly_type` VARCHAR(20) NOT NULL,
  `operate_user` VARCHAR(20),
  `monthly_status` VARCHAR(20),
  `report_url` VARCHAR(255),
  `remark` VARCHAR(255),
  `operate_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_warehouse_monthly_record_warehouse_code_operate_time` (`warehouse_code`, `operate_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_stock_warning_config` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  `material_code` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `min_stock` DECIMAL(14,4),
  `max_stock` DECIMAL(14,4),
  `warning_mode` VARCHAR(20),
  `notify_mode` VARCHAR(20),
  `is_valid` TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_stock_warning_config_material_warehouse` (`material_code`, `warehouse_code`),
  KEY `idx_stock_warning_config_valid` (`is_valid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_stock_warning_record` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `config_id` BIGINT NOT NULL,
  `material_code` VARCHAR(20) NOT NULL,
  `warehouse_code` VARCHAR(20) NOT NULL,
  `warning_type` VARCHAR(20) NOT NULL,
  `current_stock_qty` DECIMAL(14,4) NOT NULL,
  `warning_time` DATETIME NOT NULL,
  `warning_status` VARCHAR(20),
  `handle_user` VARCHAR(20),
  `handle_time` DATETIME,
  `handle_remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_stock_warning_record_config_id` (`config_id`),
  KEY `idx_stock_warning_record_warning_time` (`warning_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_system_notification` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `recipient_user_id` BIGINT,
  `recipient_code` VARCHAR(50),
  `notify_channel` VARCHAR(20) NOT NULL DEFAULT 'system',
  `notify_title` VARCHAR(100) NOT NULL,
  `notify_content` VARCHAR(500) NOT NULL,
  `target_type` VARCHAR(50),
  `target_id` BIGINT,
  `notify_status` VARCHAR(20) NOT NULL DEFAULT 'unread',
  `delivery_status` VARCHAR(20) NOT NULL DEFAULT 'delivered',
  `create_time` DATETIME NOT NULL,
  `read_time` DATETIME,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_system_notification_recipient_status` (`recipient_user_id`, `notify_status`),
  KEY `idx_system_notification_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_warehouse_check_report` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `check_scope` VARCHAR(50),
  `warehouse_code` VARCHAR(20),
  `check_type` VARCHAR(20),
  `check_result` VARCHAR(20),
  `abnormal_count` INT,
  `report_content` TEXT,
  `suggestion` VARCHAR(255),
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_warehouse_check_report_warehouse_code_create_time` (`warehouse_code`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_report_print_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `template_name` VARCHAR(50) NOT NULL,
  `report_type` VARCHAR(30) NOT NULL,
  `template_content` JSON NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(20),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_report_print_template_report_type` (`report_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_report_operation_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `operate_user` VARCHAR(20),
  `operate_time` DATETIME NOT NULL,
  `operate_type` VARCHAR(30) NOT NULL,
  `operate_content` VARCHAR(500),
  `ip_address` VARCHAR(50),
  `remark` VARCHAR(255),
  PRIMARY KEY (`id`),
  KEY `idx_report_operation_log_operate_time` (`operate_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_report_query_preference` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `report_type` VARCHAR(30) NOT NULL,
  `query_filters` JSON,
  `update_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_report_preference` (`user_id`, `report_type`),
  KEY `idx_report_query_preference_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_app_workflow_node` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `module_key` VARCHAR(50) NOT NULL,
  `node_order` INT NOT NULL,
  `node_name` VARCHAR(50) NOT NULL,
  `approver` VARCHAR(50) NOT NULL,
  `approval_mode` VARCHAR(20) NOT NULL,
  `enabled` TINYINT NOT NULL DEFAULT 1,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_app_workflow_node_scope_module` (`scope`, `module_key`),
  KEY `idx_app_workflow_node_scope_module_order` (`scope`, `module_key`, `node_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_app_module_template` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `module_key` VARCHAR(50) NOT NULL,
  `template_name` VARCHAR(100) NOT NULL,
  `template_type` VARCHAR(50),
  `template_content` JSON,
  `is_default` TINYINT NOT NULL DEFAULT 0,
  `create_user` VARCHAR(50),
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_app_module_template_scope_module` (`scope`, `module_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_app_order_timeline` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `module_key` VARCHAR(50) NOT NULL,
  `order_no` VARCHAR(50) NOT NULL,
  `action` VARCHAR(30) NOT NULL,
  `label` VARCHAR(50),
  `remark` VARCHAR(255),
  `actor` VARCHAR(50),
  `event_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_app_order_timeline_scope_module_order` (`scope`, `module_key`, `order_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_app_order_route_result` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `module_key` VARCHAR(50) NOT NULL,
  `source_order_no` VARCHAR(50) NOT NULL,
  `target_type` VARCHAR(50) NOT NULL,
  `target_order_no` VARCHAR(50) NOT NULL,
  `target_status` VARCHAR(30),
  `create_time` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_app_order_route_result_scope_module_source` (`scope`, `module_key`, `source_order_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `t_app_module_record` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `scope` VARCHAR(20) NOT NULL,
  `module_key` VARCHAR(50) NOT NULL,
  `record_code` VARCHAR(100),
  `record_name` VARCHAR(100),
  `status` VARCHAR(20),
  `biz_status` VARCHAR(30),
  `record_data` JSON,
  `create_time` DATETIME NOT NULL,
  `update_time` DATETIME NOT NULL,
  `delete_flag` TINYINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_app_module_record_scope_module` (`scope`, `module_key`),
  KEY `idx_app_module_record_scope_module_code` (`scope`, `module_key`, `record_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `t_sys_user` ADD CONSTRAINT `fk_sys_user_org_id` FOREIGN KEY (`org_id`) REFERENCES `t_sys_org` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_org` ADD CONSTRAINT `fk_sys_org_parent_id` FOREIGN KEY (`parent_id`) REFERENCES `t_sys_org` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_org` ADD CONSTRAINT `fk_sys_org_leader_id` FOREIGN KEY (`leader_id`) REFERENCES `t_sys_user` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_permission` ADD CONSTRAINT `fk_sys_permission_parent_id` FOREIGN KEY (`parent_id`) REFERENCES `t_sys_permission` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_user_role` ADD CONSTRAINT `fk_sys_user_role_user_id` FOREIGN KEY (`user_id`) REFERENCES `t_sys_user` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_user_role` ADD CONSTRAINT `fk_sys_user_role_role_id` FOREIGN KEY (`role_id`) REFERENCES `t_sys_role` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_role_perm` ADD CONSTRAINT `fk_sys_role_perm_role_id` FOREIGN KEY (`role_id`) REFERENCES `t_sys_role` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_sys_role_perm` ADD CONSTRAINT `fk_sys_role_perm_perm_id` FOREIGN KEY (`perm_id`) REFERENCES `t_sys_permission` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_material_category` ADD CONSTRAINT `fk_material_category_parent_id` FOREIGN KEY (`parent_id`) REFERENCES `t_material_category` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_material_archive` ADD CONSTRAINT `fk_material_archive_category_id` FOREIGN KEY (`category_id`) REFERENCES `t_material_category` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_archive` ADD CONSTRAINT `fk_first_warehouse_archive_manager_user_id` FOREIGN KEY (`manager_user_id`) REFERENCES `t_sys_user` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_procurement_order_detail` ADD CONSTRAINT `fk_procurement_order_detail_order_id` FOREIGN KEY (`order_id`) REFERENCES `t_procurement_order` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_procurement_approval` ADD CONSTRAINT `fk_procurement_approval_order_id` FOREIGN KEY (`order_id`) REFERENCES `t_procurement_order` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_department_material_apply_detail` ADD CONSTRAINT `fk_department_material_apply_detail_apply_id` FOREIGN KEY (`apply_id`) REFERENCES `t_department_material_apply` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_department_apply_approval` ADD CONSTRAINT `fk_department_apply_approval_apply_id` FOREIGN KEY (`apply_id`) REFERENCES `t_department_material_apply` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_inbound_detail` ADD CONSTRAINT `fk_first_warehouse_inbound_detail_inbound_id` FOREIGN KEY (`inbound_id`) REFERENCES `t_first_warehouse_inbound` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_inbound_approval` ADD CONSTRAINT `fk_first_warehouse_inbound_approval_inbound_id` FOREIGN KEY (`inbound_id`) REFERENCES `t_first_warehouse_inbound` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_outbound_detail` ADD CONSTRAINT `fk_first_warehouse_outbound_detail_outbound_id` FOREIGN KEY (`outbound_id`) REFERENCES `t_first_warehouse_outbound` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_outbound_approval` ADD CONSTRAINT `fk_first_warehouse_outbound_approval_outbound_id` FOREIGN KEY (`outbound_id`) REFERENCES `t_first_warehouse_outbound` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_check_detail` ADD CONSTRAINT `fk_first_warehouse_check_detail_check_id` FOREIGN KEY (`check_id`) REFERENCES `t_first_warehouse_check_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_check_approval` ADD CONSTRAINT `fk_first_warehouse_check_approval_check_id` FOREIGN KEY (`check_id`) REFERENCES `t_first_warehouse_check_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_return_detail` ADD CONSTRAINT `fk_first_warehouse_return_detail_return_id` FOREIGN KEY (`return_id`) REFERENCES `t_first_warehouse_return_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_return_approval` ADD CONSTRAINT `fk_first_warehouse_return_approval_return_id` FOREIGN KEY (`return_id`) REFERENCES `t_first_warehouse_return_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_return_inbound_rel` ADD CONSTRAINT `fk_first_warehouse_return_inbound_rel_return_id` FOREIGN KEY (`return_id`) REFERENCES `t_first_warehouse_return_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_return_inbound_rel` ADD CONSTRAINT `fk_first_warehouse_return_inbound_rel_inbound_no` FOREIGN KEY (`inbound_no`) REFERENCES `t_first_warehouse_inbound` (`inbound_no`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_loss_detail` ADD CONSTRAINT `fk_first_warehouse_loss_detail_loss_id` FOREIGN KEY (`loss_id`) REFERENCES `t_first_warehouse_loss_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_loss_approval` ADD CONSTRAINT `fk_first_warehouse_loss_approval_loss_id` FOREIGN KEY (`loss_id`) REFERENCES `t_first_warehouse_loss_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_overplus_detail` ADD CONSTRAINT `fk_first_warehouse_overplus_detail_overflow_id` FOREIGN KEY (`overflow_id`) REFERENCES `t_first_warehouse_overplus_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_first_warehouse_overplus_approval` ADD CONSTRAINT `fk_first_warehouse_overplus_approval_overflow_id` FOREIGN KEY (`overflow_id`) REFERENCES `t_first_warehouse_overplus_main` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_inventory_change_log` ADD CONSTRAINT `fk_inventory_change_log_material_code` FOREIGN KEY (`material_code`) REFERENCES `t_material_archive` (`material_code`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_stock_warning_config` ADD CONSTRAINT `fk_stock_warning_config_material_code` FOREIGN KEY (`material_code`) REFERENCES `t_material_archive` (`material_code`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_stock_warning_config` ADD CONSTRAINT `fk_stock_warning_config_warehouse_code` FOREIGN KEY (`warehouse_code`) REFERENCES `t_first_warehouse_archive` (`warehouse_code`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_stock_warning_record` ADD CONSTRAINT `fk_stock_warning_record_config_id` FOREIGN KEY (`config_id`) REFERENCES `t_stock_warning_config` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_system_notification` ADD CONSTRAINT `fk_system_notification_recipient_user_id` FOREIGN KEY (`recipient_user_id`) REFERENCES `t_sys_user` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE `t_report_query_preference` ADD CONSTRAINT `fk_report_query_preference_user_id` FOREIGN KEY (`user_id`) REFERENCES `t_sys_user` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT;

SET FOREIGN_KEY_CHECKS = 1;
