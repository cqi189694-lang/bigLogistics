import mysql from "mysql2/promise";
import { env } from "../config/env.js";
import models, { sequelize } from "../models/index.js";

let databaseReady = false;
let databaseError = null;

function now() {
  return new Date();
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

async function loadAdminSeed() {
  return {
    users: [
      {
        id: 1,
        username: "admin_01",
        passwordHash:
          "93e03ce61a769dc67113f9446f07f5c6f65e0d83ea5428ca9f2e3719f6fefc38",
        realName: "系统管理员",
        phone: "13800138000",
        email: "admin@example.com",
        orgId: 1,
        status: 1,
        deleteFlag: 0,
        roleIds: [1],
        directPermissionIds: [],
        createTime: now().toISOString(),
        updateTime: now().toISOString(),
      },
    ],
    organizations: [
      {
        id: 1,
        orgCode: "ROOT",
        orgName: "医院后勤部",
        parentId: null,
        leaderId: 1,
        contact: "021-00000001",
        deleteFlag: 0,
        createTime: now().toISOString(),
        updateTime: now().toISOString(),
      },
    ],
    roles: [
      {
        id: 1,
        roleName: "超级管理员",
        roleDesc: "拥有全部功能和数据权限",
        permissionIds: [],
        deleteFlag: 0,
        createTime: now().toISOString(),
        updateTime: now().toISOString(),
      },
    ],
    permissions: [],
    logs: [],
  };
}

async function seedAdminData() {
  const {
    SysOrg,
    SysUser,
    SysRole,
    SysPermission,
    SysUserRole,
    SysRolePerm,
    SysOperationLog,
  } = models;

  const userCount = await SysUser.count();
  if (userCount > 0 || !env.database.seedAdmin) {
    return;
  }

  const seed = await loadAdminSeed();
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

export async function initDatabase() {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();

    if (env.database.sync) {
      await sequelize.sync({ force: env.database.forceSync });
    }

    await seedAdminData();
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
