import mysql from "mysql2/promise";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { DataTypes } from "sequelize";
import { env } from "../config/env.js";
import models, { sequelize } from "../models/index.js";

let databaseReady = false;
let databaseError = null;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const adminSeedPath = path.resolve(__dirname, "../../data/admin.json");

function now() {
  return new Date();
}

function hashPassword(plain) {
  return crypto.createHash("sha256").update(String(plain)).digest("hex");
}

async function ensureDatabaseExists() {
  const connection = await mysql.createConnection({
    host: env.database.host,
    port: env.database.port,
    user: env.database.user,
    password: env.database.password,
  });

  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${env.database.name}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await connection.end();
}

async function ensureWorkflowSchema() {
  const queryInterface = sequelize.getQueryInterface();
  const tableColumns = {
    t_app_workflow_node: {
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      is_latest: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    },
    t_procurement_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_department_apply_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_inbound_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_inbound: {
      warehouse_code: { type: DataTypes.STRING(20), allowNull: true },
    },
    t_first_warehouse_outbound_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_check_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_return_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_loss_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
    t_first_warehouse_overplus_approval: {
      node_order: { type: DataTypes.INTEGER, allowNull: true },
      node_name: { type: DataTypes.STRING(50), allowNull: true },
      approval_mode: { type: DataTypes.STRING(20), allowNull: true },
      approval_time_limit: { type: DataTypes.INTEGER, allowNull: true },
      timeout_reminded: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
      timeout_remind_time: { type: DataTypes.DATE, allowNull: true },
    },
  };

  for (const [tableName, columns] of Object.entries(tableColumns)) {
    const currentColumns = await queryInterface.describeTable(tableName).catch(() => null);
    if (!currentColumns) continue;

    for (const [columnName, definition] of Object.entries(columns)) {
      if (currentColumns[columnName]) continue;
      await queryInterface.addColumn(tableName, columnName, definition);
    }
  }
}

async function ensureSystemNotificationSchema() {
  const queryInterface = sequelize.getQueryInterface();
  const currentColumns = await queryInterface.describeTable("t_system_notification").catch(() => null);
  if (currentColumns) return;

  await queryInterface.createTable("t_system_notification", {
    id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true,
      autoIncrement: true,
    },
    recipient_user_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    recipient_code: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    notify_channel: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "system",
    },
    notify_title: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    notify_content: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    target_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    target_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    notify_status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "unread",
    },
    delivery_status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "delivered",
    },
    create_time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    read_time: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    delete_flag: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
  });
  await queryInterface.addIndex("t_system_notification", ["recipient_user_id", "notify_status"], {
    name: "idx_system_notification_recipient_status",
  });
  await queryInterface.addIndex("t_system_notification", ["target_type", "target_id"], {
    name: "idx_system_notification_target",
  });
}

async function ensurePreSyncSchema() {
  const queryInterface = sequelize.getQueryInterface();
  const tableColumns = {
    t_first_warehouse_inbound: {
      warehouse_code: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    t_material_archive: {
      package_unit: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      package_description: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      brand: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      supplier_code: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    t_enterprise_archive: {
      org_code: {
        type: DataTypes.STRING(18),
        allowNull: true,
      },
      legal_person: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      tax_code: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      contact_address: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      bank_info: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
    },
    t_sys_user: {
      avatar_url: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
    },
    t_report_operation_log: {
      operate_content: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
  };

  for (const [tableName, columns] of Object.entries(tableColumns)) {
    const currentColumns = await queryInterface.describeTable(tableName).catch(() => null);
    if (!currentColumns) continue;

    for (const [columnName, definition] of Object.entries(columns)) {
      if (currentColumns[columnName]) {
        if (tableName === "t_report_operation_log" && columnName === "operate_content") {
          await queryInterface.changeColumn(tableName, columnName, definition);
        }
        continue;
      }
      await queryInterface.addColumn(tableName, columnName, definition);
    }
  }
}

async function loadAdminSeed() {
  const raw = await fs.readFile(adminSeedPath, "utf8");
  return JSON.parse(raw);
}

async function seedAdminData(seed) {
  const {
    SysOrg,
    SysUser,
    SysRole,
    SysPermission,
    SysUserRole,
    SysUserPerm,
    SysRolePerm,
    SysOperationLog,
  } = models;

  const userCount = await SysUser.count();
  if (userCount > 0 || !env.database.seedAdmin) {
    return;
  }

  const transaction = await sequelize.transaction();

  try {
    await SysPermission.bulkCreate(
      (seed.permissions || []).map((item) => ({
        id: item.id,
        perm_name: item.permName,
        perm_code: item.permCode,
        perm_type: Number(item.permType || 1),
        parent_id: item.parentId ?? null,
        create_time: item.createTime || now(),
        update_time: item.updateTime || now(),
        delete_flag: Number(item.deleteFlag || 0),
      })),
      { transaction }
    );

    await SysRole.bulkCreate(
      (seed.roles || []).map((item) => ({
        id: item.id,
        role_name: item.roleName,
        role_desc: item.roleDesc || "",
        create_time: item.createTime || now(),
        update_time: item.updateTime || now(),
        delete_flag: Number(item.deleteFlag || 0),
      })),
      { transaction }
    );

    await SysOrg.bulkCreate(
      (seed.organizations || []).map((item) => ({
        id: item.id,
        org_code: item.orgCode,
        org_name: item.orgName,
        parent_id: item.parentId ?? null,
        leader_id: null,
        contact: item.contact || "",
        create_time: item.createTime || now(),
        update_time: item.updateTime || now(),
        delete_flag: Number(item.deleteFlag || 0),
      })),
      { transaction }
    );

    await SysUser.bulkCreate(
      (seed.users || []).map((item) => ({
        id: item.id,
        username: item.username,
        password: item.passwordHash,
        real_name: item.realName,
        phone: item.phone || "",
        email: item.email || "",
        avatar_url: item.avatarUrl || "",
        org_id: item.orgId,
        status: Number(item.status ?? 1),
        create_time: item.createTime || now(),
        update_time: item.updateTime || now(),
        delete_flag: Number(item.deleteFlag || 0),
      })),
      { transaction }
    );

    for (const item of seed.organizations || []) {
      if (item.leaderId) {
        await SysOrg.update(
          { leader_id: item.leaderId },
          { where: { id: item.id }, transaction }
        );
      }
    }

    await SysUserRole.bulkCreate(
      (seed.users || []).flatMap((user) =>
        (user.roleIds || []).map((roleId, index) => ({
          id: Number(`${user.id}${index + 1}`),
          user_id: user.id,
          role_id: Number(roleId),
          create_time: user.createTime || now(),
        }))
      ),
      { transaction }
    );

    await SysUserPerm.bulkCreate(
      (seed.users || []).flatMap((user) =>
        (user.directPermissionIds || []).map((permId, index) => ({
          id: Number(`${user.id}9${index + 1}`),
          user_id: user.id,
          perm_id: Number(permId),
          create_time: user.createTime || now(),
        }))
      ),
      { transaction }
    );

    await SysRolePerm.bulkCreate(
      (seed.roles || []).flatMap((role) =>
        (role.permissionIds || []).map((permId, index) => ({
          id: Number(`${role.id}${index + 1}`),
          role_id: role.id,
          perm_id: Number(permId),
          create_time: role.createTime || now(),
        }))
      ),
      { transaction }
    );

    await SysOperationLog.bulkCreate(
      (seed.logs || []).map((item) => ({
        id: item.id,
        operate_user: item.operateUser || "system",
        operate_type: item.operateType || "seed",
        target_type: item.targetType || "system",
        target_id: item.targetId ?? null,
        operate_content: item.operateContent || "seed data",
        ip_address: item.ipAddress || "127.0.0.1",
        operate_time: item.operateTime || now(),
      })),
      { transaction }
    );

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function ensurePermissionCatalog(seed) {
  const { SysPermission } = models;
  const permissions = seed.permissions || [];

  if (!permissions.length) {
    return;
  }

  const existingPermissions = await SysPermission.findAll({
    where: {
      perm_code: permissions.map((item) => item.permCode),
    },
  });
  const existingByCode = new Map(
    existingPermissions.map((item) => [item.perm_code, item])
  );
  const missingPermissions = permissions.filter(
    (item) => !existingByCode.has(item.permCode)
  );

  if (missingPermissions.length) {
    await SysPermission.bulkCreate(
      missingPermissions.map((item) => ({
        perm_name: item.permName,
        perm_code: item.permCode,
        perm_type: Number(item.permType || 1),
        parent_id: item.parentId ?? null,
        create_time: item.createTime || now(),
        update_time: item.updateTime || now(),
        delete_flag: Number(item.deleteFlag || 0),
      }))
    );
  }

  await Promise.all(
    existingPermissions.map((permission) => {
      const seedPermission = permissions.find(
        (item) => item.permCode === permission.perm_code
      );

      if (!seedPermission) {
        return Promise.resolve();
      }

      return permission.update({
        perm_name: seedPermission.permName,
        perm_type: Number(seedPermission.permType || 1),
        parent_id: seedPermission.parentId ?? null,
        update_time: seedPermission.updateTime || now(),
        delete_flag: Number(seedPermission.deleteFlag || 0),
      });
    })
  );
}

async function ensureRolePermissionBindings(seed) {
  const { SysPermission, SysRole, SysRolePerm } = models;
  const roles = seed.roles || [];
  const permissions = seed.permissions || [];

  if (!roles.length || !permissions.length) {
    return;
  }

  const permissionCodeBySeedId = new Map(
    permissions.map((item) => [Number(item.id), item.permCode])
  );
  const currentPermissions = await SysPermission.findAll({
    where: {
      perm_code: permissions.map((item) => item.permCode),
    },
  });
  const permissionIdByCode = new Map(
    currentPermissions.map((item) => [item.perm_code, Number(item.id)])
  );

  for (const roleSeed of roles) {
    const role = await SysRole.findByPk(roleSeed.id);

    if (!role) {
      continue;
    }

    const existingBindings = await SysRolePerm.findAll({
      where: { role_id: role.id },
    });
    const existingPermissionIds = new Set(
      existingBindings.map((item) => Number(item.perm_id))
    );

    const permIds = (roleSeed.permissionIds || [])
      .map((seedPermissionId) =>
        permissionIdByCode.get(permissionCodeBySeedId.get(Number(seedPermissionId)))
      )
      .filter(Boolean);

    const missingPermissionIds = permIds.filter(
      (permId) => !existingPermissionIds.has(Number(permId))
    );

    if (!missingPermissionIds.length) {
      continue;
    }

    await SysRolePerm.bulkCreate(
      missingPermissionIds.map((permId) => ({
        role_id: role.id,
        perm_id: permId,
        create_time: roleSeed.createTime || now(),
      }))
    );
  }
}

async function ensureBootstrapAdmin() {
  const { SysUser, SysUserRole } = models;
  const current = await SysUser.findOne({ where: { username: "admin" } });
  const payload = {
    password: hashPassword("admin"),
    real_name: "超级管理员",
    phone: "13800000000",
    email: "admin@biglogistics.local",
    org_id: 1,
    status: 1,
    update_time: now(),
    delete_flag: 0,
  };

  let user = current;
  if (user) {
    await user.update(payload);
  } else {
    user = await SysUser.create({
      username: "admin",
      create_time: now(),
      avatar_url: "",
      ...payload,
    });
  }

  const binding = await SysUserRole.findOne({
    where: { user_id: user.id, role_id: 1 },
  });
  if (!binding) {
    await SysUserRole.create({
      user_id: user.id,
      role_id: 1,
      create_time: now(),
    });
  }
}

export async function initDatabase() {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    await ensurePreSyncSchema();

    if (env.database.sync) {
      await sequelize.sync({ force: env.database.forceSync });
    }

    await ensureWorkflowSchema();
    await ensureSystemNotificationSchema();

    const seed = await loadAdminSeed();

    await seedAdminData(seed);

    if (env.database.seedAdmin) {
      await ensurePermissionCatalog(seed);
      await ensureRolePermissionBindings(seed);
      await ensureBootstrapAdmin();
    }

    databaseReady = true;
    databaseError = null;
  } catch (error) {
    databaseReady = false;
    databaseError = error;
    throw error;
  }
}

export function getDatabaseStatus() {
  return {
    ready: databaseReady,
    dialect: env.database.dialect,
    database: env.database.name,
    host: env.database.host,
    port: env.database.port,
    error: databaseError ? databaseError.message : null,
  };
}
