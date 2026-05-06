import crypto from "node:crypto";
import { Op } from "sequelize";
import models, { sequelize } from "../models/index.js";
import { HttpError } from "../utils/httpError.js";

const {
  SysUser,
  SysOrg,
  SysRole,
  SysPermission,
  SysUserRole,
  SysUserPerm,
  SysRolePerm,
  SysOperationLog,
  FirstWarehouseArchive,
} = models;

const usernameReg = /^[A-Za-z0-9_]{6,20}$/;
const phoneReg = /^1\d{10}$/;
const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const orgCodeReg = /^[A-Za-z0-9]{4,10}$/;
const DEFAULT_PASSWORD = "123456a";

function now() {
  return new Date();
}

function hashPassword(plain) {
  return crypto.createHash("sha256").update(plain).digest("hex");
}

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function getOperator(payload = {}) {
  return payload.operator || "system";
}

function getIpAddress(payload = {}) {
  return payload.ipAddress || "127.0.0.1";
}

function hasActorPermission(payload = {}, code) {
  return Array.isArray(payload.actorPermissionCodes) && payload.actorPermissionCodes.includes(code);
}

function ensureActorPermission(payload, code, message) {
  if (!hasActorPermission(payload, code)) {
    throw new HttpError(403, message);
  }
}

async function logOperation(payload, transaction) {
  await SysOperationLog.create(
    {
      operate_user: getOperator(payload),
      operate_type: payload.operateType,
      target_type: payload.targetType,
      target_id: payload.targetId || null,
      operate_content: payload.operateContent,
      ip_address: getIpAddress(payload),
      operate_time: now(),
    },
    { transaction }
  );
}

function mapPermission(permission) {
  return {
    id: permission.id,
    permName: permission.perm_name,
    permCode: permission.perm_code,
    permType: permission.perm_type,
    parentId: permission.parent_id,
    createTime: toIso(permission.create_time),
    updateTime: toIso(permission.update_time),
    deleteFlag: permission.delete_flag,
  };
}

function mapRole(role) {
  return {
    id: role.id,
    roleName: role.role_name,
    roleDesc: role.role_desc,
    createTime: toIso(role.create_time),
    updateTime: toIso(role.update_time),
    deleteFlag: role.delete_flag,
  };
}

function mapOrganization(org, leaderName = "") {
  return {
    id: org.id,
    orgCode: org.org_code,
    orgName: org.org_name,
    parentId: org.parent_id,
    leaderId: org.leader_id,
    leaderName,
    contact: org.contact || "",
    createTime: toIso(org.create_time),
    updateTime: toIso(org.update_time),
    deleteFlag: org.delete_flag,
  };
}

function mapLog(log) {
  return {
    id: log.id,
    operateUser: log.operate_user,
    operateType: log.operate_type,
    targetType: log.target_type,
    targetId: log.target_id,
    operateContent: log.operate_content,
    ipAddress: log.ip_address,
    operateTime: toIso(log.operate_time),
  };
}

async function ensureRoleIds(roleIds = [], transaction) {
  if (!roleIds.length) return;
  const count = await SysRole.count({
    where: { id: roleIds.map(Number), delete_flag: 0 },
    transaction,
  });
  if (count !== roleIds.length) {
    throw new HttpError(400, "所选角色无效，请重新选择");
  }
}

async function ensurePermissionIds(permissionIds = [], transaction) {
  if (!permissionIds.length) return;
  const count = await SysPermission.count({
    where: { id: permissionIds.map(Number), delete_flag: 0 },
    transaction,
  });
  if (count !== permissionIds.length) {
    throw new HttpError(400, "所选权限无效，请重新选择");
  }
}

async function ensureOrganization(orgId, transaction) {
  const org = await SysOrg.findOne({
    where: { id: Number(orgId), delete_flag: 0 },
    transaction,
  });
  if (!org) {
    throw new HttpError(400, "所选组织无效，请重新选择");
  }
  return org;
}

async function ensurePermissionParent(permissionId, parentId, transaction) {
  if (!parentId) return null;

  const permissions = await SysPermission.findAll({
    where: { delete_flag: 0 },
    transaction,
  });
  const parent = permissions.find((item) => Number(item.id) === Number(parentId));
  if (!parent) {
    throw new HttpError(400, "所选权限无效，请重新选择");
  }
  if (permissionId && Number(permissionId) === Number(parentId)) {
    throw new HttpError(400, "父级权限不可为自身子权限，请勿非法调整");
  }

  let cursor = parent.parent_id;
  while (cursor) {
    if (permissionId && Number(cursor) === Number(permissionId)) {
      throw new HttpError(400, "父级权限不可为自身子权限，请勿非法调整");
    }
    const current = permissions.find((item) => Number(item.id) === Number(cursor));
    if (!current) break;
    cursor = current.parent_id;
  }

  return parent;
}

async function getUserAssociationIssues(userIds, transaction) {
  if (!userIds.length) return new Map();

  const [leaderOrgs, warehouseManagers] = await Promise.all([
    SysOrg.findAll({
      where: { leader_id: userIds, delete_flag: 0 },
      transaction,
    }),
    FirstWarehouseArchive.findAll({
      where: { manager_user_id: userIds, delete_flag: 0 },
      transaction,
    }),
  ]);

  const issues = new Map();
  const appendIssue = (userId, text) => {
    if (!issues.has(userId)) issues.set(userId, []);
    issues.get(userId).push(text);
  };

  leaderOrgs.forEach((item) => {
    appendIssue(item.leader_id, `组织负责人：${item.org_name}`);
  });

  warehouseManagers.forEach((item) => {
    appendIssue(item.manager_user_id, `库房管理员：${item.warehouse_name || item.warehouse_code}`);
  });

  return issues;
}

async function getRoleBindings(userIds) {
  const bindings = await SysUserRole.findAll({
    where: { user_id: userIds },
    include: [
      {
        model: SysRole,
        as: "role",
        where: { delete_flag: 0 },
        required: false,
      },
    ],
  });

  const roleIdsByUserId = new Map();
  const rolesByUserId = new Map();

  for (const binding of bindings) {
    const userId = binding.user_id;
    if (!roleIdsByUserId.has(userId)) roleIdsByUserId.set(userId, []);
    if (!rolesByUserId.has(userId)) rolesByUserId.set(userId, []);
    roleIdsByUserId.get(userId).push(binding.role_id);
    if (binding.role) rolesByUserId.get(userId).push(binding.role);
  }

  return { roleIdsByUserId, rolesByUserId };
}

async function getPermissionMaps(roleIds) {
  if (!roleIds.length) {
    return { permissionIdsByRoleId: new Map(), permissionsByRoleId: new Map() };
  }

  const bindings = await SysRolePerm.findAll({
    where: { role_id: roleIds },
    include: [
      {
        model: SysPermission,
        as: "permission",
        where: { delete_flag: 0 },
        required: false,
      },
    ],
  });

  const permissionIdsByRoleId = new Map();
  const permissionsByRoleId = new Map();

  for (const binding of bindings) {
    const roleId = binding.role_id;
    if (!permissionIdsByRoleId.has(roleId)) permissionIdsByRoleId.set(roleId, []);
    if (!permissionsByRoleId.has(roleId)) permissionsByRoleId.set(roleId, []);
    permissionIdsByRoleId.get(roleId).push(binding.perm_id);
    if (binding.permission) permissionsByRoleId.get(roleId).push(binding.permission);
  }

  return { permissionIdsByRoleId, permissionsByRoleId };
}

async function getDirectPermissionBindings(userIds) {
  if (!userIds.length) {
    return { directPermissionIdsByUserId: new Map(), directPermissionsByUserId: new Map() };
  }

  const bindings = await SysUserPerm.findAll({
    where: { user_id: userIds },
    include: [
      {
        model: SysPermission,
        as: "permission",
        where: { delete_flag: 0 },
        required: false,
      },
    ],
  });

  const directPermissionIdsByUserId = new Map();
  const directPermissionsByUserId = new Map();

  for (const binding of bindings) {
    const userId = binding.user_id;
    if (!directPermissionIdsByUserId.has(userId)) directPermissionIdsByUserId.set(userId, []);
    if (!directPermissionsByUserId.has(userId)) directPermissionsByUserId.set(userId, []);
    directPermissionIdsByUserId.get(userId).push(binding.perm_id);
    if (binding.permission) directPermissionsByUserId.get(userId).push(binding.permission);
  }

  return { directPermissionIdsByUserId, directPermissionsByUserId };
}

async function enrichUsers(users) {
  if (!users.length) return [];

  const orgIds = [...new Set(users.map((item) => item.org_id).filter(Boolean))];
  const orgs = await SysOrg.findAll({ where: { id: orgIds, delete_flag: 0 } });
  const orgById = new Map(orgs.map((item) => [item.id, item]));

  const { roleIdsByUserId, rolesByUserId } = await getRoleBindings(users.map((item) => item.id));
  const { directPermissionIdsByUserId, directPermissionsByUserId } = await getDirectPermissionBindings(
    users.map((item) => item.id)
  );
  const allRoleIds = [...new Set([...roleIdsByUserId.values()].flat())];
  const { permissionIdsByRoleId, permissionsByRoleId } = await getPermissionMaps(allRoleIds);

  return users.map((user) => {
    const roles = rolesByUserId.get(user.id) || [];
    const roleIds = roleIdsByUserId.get(user.id) || [];
    const directPermissionIds = directPermissionIdsByUserId.get(user.id) || [];
    const permissionIds = [
      ...new Set([
        ...roleIds.flatMap((roleId) => permissionIdsByRoleId.get(roleId) || []),
        ...directPermissionIds,
      ]),
    ];
    const permissionCodes = [
      ...new Set(
        [
          ...roleIds.flatMap((roleId) => (permissionsByRoleId.get(roleId) || []).map((item) => item.perm_code)),
          ...(directPermissionsByUserId.get(user.id) || []).map((item) => item.perm_code),
        ]
      ),
    ];

    return {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      phone: user.phone || "",
      email: user.email || "",
      avatarUrl: user.avatar_url || "",
      orgId: user.org_id,
      orgName: orgById.get(user.org_id)?.org_name || "",
      roleIds,
      roleNames: roles.map((item) => item.role_name),
      directPermissionIds,
      permissionIds,
      permissionCodes,
      status: user.status,
      deleteFlag: user.delete_flag,
      createTime: toIso(user.create_time),
      updateTime: toIso(user.update_time),
    };
  });
}

function buildOrganizationTree(items, parentId = null) {
  return items
    .filter((item) => (item.parentId ?? null) === parentId)
    .map((item) => ({
      ...item,
      children: buildOrganizationTree(items, item.id),
    }));
}

function ensureNoOrgCycle(orgs, targetId, parentId) {
  if (!parentId) return;
  if (Number(targetId) === Number(parentId)) {
    throw new HttpError(400, "父级组织不可为自身子组织，请勿非法调整");
  }

  let cursor = parentId;
  while (cursor) {
    const current = orgs.find((item) => Number(item.id) === Number(cursor));
    if (!current) break;
    if (Number(current.parentId) === Number(targetId)) {
      throw new HttpError(400, "父级组织不可为自身子组织，请勿非法调整");
    }
    cursor = current.parentId;
  }
}

function getOrgDepth(orgs, parentId) {
  let depth = 1;
  let cursor = parentId;
  while (cursor) {
    const current = orgs.find((item) => Number(item.id) === Number(cursor));
    if (!current) break;
    depth += 1;
    cursor = current.parentId;
  }
  return depth;
}

export async function getAdminOverview() {
  const [userCount, orgCount, roleCount, permissionCount, orgs, roles, permissions] =
    await Promise.all([
      SysUser.count({ where: { delete_flag: 0 } }),
      SysOrg.count({ where: { delete_flag: 0 } }),
      SysRole.count({ where: { delete_flag: 0 } }),
      SysPermission.count({ where: { delete_flag: 0 } }),
      SysOrg.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
      SysRole.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
      SysPermission.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    ]);

  return {
    stats: { userCount, orgCount, roleCount, permissionCount },
    options: {
      organizations: orgs.map((item) => mapOrganization(item)),
      roles: roles.map((item) => mapRole(item)),
      permissions: permissions.map((item) => mapPermission(item)),
    },
  };
}

export async function listUsersService(filters = {}) {
  const keyword = String(filters.keyword || "").trim();
  const status = filters.status;
  const orgId = filters.orgId ? Number(filters.orgId) : null;

  const where = { delete_flag: 0 };
  if (status !== undefined && status !== "") where.status = Number(status);
  if (orgId) where.org_id = orgId;

  const users = await SysUser.findAll({ where, order: [["id", "ASC"]] });
  let enriched = await enrichUsers(users);

  if (keyword) {
    const needle = keyword.toLowerCase();
    enriched = enriched.filter((item) =>
      [item.username, item.realName, item.phone, item.email, item.orgName]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  }

  return enriched;
}

export async function getUserService(id) {
  const user = await SysUser.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!user) throw new HttpError(404, "用户不存在");
  const [result] = await enrichUsers([user]);
  return result;
}

export async function createUserService(payload) {
  if (!payload.username || !usernameReg.test(payload.username)) {
    throw new HttpError(400, "用户名不符合规范，请修改后重试");
  }
  if (!payload.realName || String(payload.realName).trim() === "") {
    throw new HttpError(400, "请完善必填信息");
  }
  if (!payload.orgId) {
    throw new HttpError(400, "请完善必填信息");
  }
  if (payload.phone && !phoneReg.test(payload.phone)) {
    throw new HttpError(400, "请输入合法手机号");
  }
  if (payload.email && !emailReg.test(payload.email)) {
    throw new HttpError(400, "请输入合法邮箱");
  }

  const transaction = await sequelize.transaction();

  try {
    const exists = await SysUser.findOne({
      where: { username: payload.username.trim() },
      transaction,
    });
    if (exists?.delete_flag === 1) {
      throw new HttpError(409, "该用户名已被历史删除用户占用，请更换用户名后重试");
    }
    if (exists) {
      throw new HttpError(409, "用户名已存在/不符合规范，请修改后重试");
    }

    await ensureOrganization(payload.orgId, transaction);
    const roleIds = (payload.roleIds || []).map(Number);
    const directPermissionIds = (payload.directPermissionIds || []).map(Number);

    if (roleIds.length || directPermissionIds.length) {
      ensureActorPermission(payload, "sys:permission:assign", "无权限分配角色或直接权限");
    }

    await ensureRoleIds(roleIds, transaction);
    await ensurePermissionIds(directPermissionIds, transaction);

    const user = await SysUser.create(
      {
        username: payload.username.trim(),
        password: hashPassword(DEFAULT_PASSWORD),
        real_name: payload.realName.trim(),
        phone: payload.phone?.trim() || "",
        email: payload.email?.trim() || "",
        org_id: Number(payload.orgId),
        status: 1,
        create_time: now(),
        update_time: now(),
        delete_flag: 0,
      },
      { transaction }
    );

    if (roleIds.length) {
      await SysUserRole.bulkCreate(
        roleIds.map((roleId) => ({
          user_id: user.id,
          role_id: roleId,
          create_time: now(),
        })),
        { transaction }
      );
    }
    if (directPermissionIds.length) {
      await SysUserPerm.bulkCreate(
        directPermissionIds.map((permId) => ({
          user_id: user.id,
          perm_id: permId,
          create_time: now(),
        })),
        { transaction }
      );
    }
    await logOperation(
      {
        ...payload,
        operateType: "新增用户",
        targetType: "user",
        targetId: user.id,
        operateContent: `新增用户 ${user.username}，默认密码为 ${DEFAULT_PASSWORD}`,
      },
      transaction
    );

    await transaction.commit();
    return {
      ...(await getUserService(user.id)),
      defaultPassword: DEFAULT_PASSWORD,
    };
  } catch (error) {
    await transaction.rollback();
    if (error?.name === "SequelizeUniqueConstraintError") {
      throw new HttpError(409, "用户名已存在，请修改后重试");
    }
    throw error;
  }
}

export async function updateUserService(id, payload) {
  const transaction = await sequelize.transaction();

  try {
    const user = await SysUser.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!user) throw new HttpError(404, "用户不存在");

    if (payload.username && payload.username !== user.username) {
      throw new HttpError(400, "用户名不可修改");
    }
    const touchesUserProfile =
      payload.realName !== undefined ||
      payload.phone !== undefined ||
      payload.email !== undefined ||
      payload.orgId !== undefined;
    const touchesPermissionAssignment =
      payload.roleIds !== undefined || payload.directPermissionIds !== undefined;

    if (touchesUserProfile) {
      ensureActorPermission(payload, "sys:user:edit", "无权限编辑用户基础信息");
    }
    if (touchesPermissionAssignment) {
      ensureActorPermission(payload, "sys:permission:assign", "无权限分配角色或直接权限");
    }

    if (payload.phone && !phoneReg.test(payload.phone)) {
      throw new HttpError(400, "请输入合法手机号");
    }
    if (payload.email && !emailReg.test(payload.email)) {
      throw new HttpError(400, "请输入合法邮箱");
    }
    if (payload.realName !== undefined && String(payload.realName).trim() === "") {
      throw new HttpError(400, "请完善必填信息");
    }

    if (payload.orgId !== undefined) {
      await ensureOrganization(payload.orgId, transaction);
      user.org_id = Number(payload.orgId);
    }

    const roleIds = payload.roleIds ? payload.roleIds.map(Number) : null;
    const directPermissionIds =
      payload.directPermissionIds !== undefined ? payload.directPermissionIds.map(Number) : null;
    await ensureRoleIds(roleIds || [], transaction);
    await ensurePermissionIds(directPermissionIds || [], transaction);

    if (payload.realName !== undefined) {
      user.real_name = payload.realName.trim();
    }
    if (payload.phone !== undefined) {
      user.phone = payload.phone?.trim() || "";
    }
    if (payload.email !== undefined) {
      user.email = payload.email?.trim() || "";
    }
    user.update_time = now();
    await user.save({ transaction });

    if (roleIds) {
      await SysUserRole.destroy({ where: { user_id: user.id }, transaction });
      if (roleIds.length) {
        await SysUserRole.bulkCreate(
          roleIds.map((roleId) => ({
            user_id: user.id,
            role_id: roleId,
            create_time: now(),
          })),
          { transaction }
        );
      }
    }
    if (directPermissionIds) {
      await SysUserPerm.destroy({ where: { user_id: user.id }, transaction });
      if (directPermissionIds.length) {
        await SysUserPerm.bulkCreate(
          directPermissionIds.map((permId) => ({
            user_id: user.id,
            perm_id: permId,
            create_time: now(),
          })),
          { transaction }
        );
      }
    }

    await logOperation(
      {
        ...payload,
        operateType: "编辑用户",
        targetType: "user",
        targetId: user.id,
        operateContent: `编辑用户 ${user.username}`,
      },
      transaction
    );

    await transaction.commit();
    return getUserService(user.id);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function setUserStatusService(ids, status, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const targetIds = ids.map(Number);
    const users = await SysUser.findAll({
      where: { id: targetIds, delete_flag: 0 },
      transaction,
    });
    if (users.length !== targetIds.length) {
      throw new HttpError(404, "用户不存在");
    }

    if (Number(status) === 0) {
      const issuesByUserId = await getUserAssociationIssues(targetIds, transaction);
      const blocked = users
        .filter((item) => (issuesByUserId.get(item.id) || []).length > 0)
        .map((item) => `${item.username}（${issuesByUserId.get(item.id).join("；")}）`);

      if (blocked.length) {
        throw new HttpError(400, `该用户存在职责关联，无法禁用，请先解除关联：${blocked.join("，")}`);
      }
    }

    for (const user of users) {
      user.status = Number(status);
      user.update_time = now();
      await user.save({ transaction });
    }

    await logOperation(
      {
        ...payload,
        operateType: Number(status) === 1 ? "启用用户" : "禁用用户",
        targetType: "user",
        operateContent: `${Number(status) === 1 ? "启用" : "禁用"}用户 ${targetIds.join(",")}`,
      },
      transaction
    );

    await transaction.commit();
    if (ids.length === 1) return [await getUserService(ids[0])];
    return Promise.all(users.map((item) => getUserService(item.id)));
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function resetPasswordService(ids, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const users = await SysUser.findAll({
      where: { id: ids.map(Number), delete_flag: 0 },
      transaction,
    });

    for (const user of users) {
      user.password = hashPassword(DEFAULT_PASSWORD);
      user.update_time = now();
      await user.save({ transaction });
    }

    await logOperation(
      {
        ...payload,
        operateType: "重置密码",
        targetType: "user",
        operateContent: `重置密码 ${ids.join(",")}`,
      },
      transaction
    );

    await transaction.commit();

    return {
      users: await Promise.all(users.map((item) => getUserService(item.id))),
      defaultPassword: DEFAULT_PASSWORD,
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function deleteUserService(id, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const user = await SysUser.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!user) throw new HttpError(404, "用户不存在");

    const issuesByUserId = await getUserAssociationIssues([user.id], transaction);
    const issues = issuesByUserId.get(user.id) || [];
    if (issues.length) {
      throw new HttpError(400, `该用户存在职责关联，无法删除，请先解除关联：${issues.join("；")}`);
    }

    user.delete_flag = 1;
    user.status = 0;
    user.update_time = now();
    await user.save({ transaction });
    await SysUserRole.destroy({ where: { user_id: user.id }, transaction });
    await SysUserPerm.destroy({ where: { user_id: user.id }, transaction });

    await logOperation(
      {
        ...payload,
        operateType: "删除用户",
        targetType: "user",
        targetId: user.id,
        operateContent: `删除用户 ${user.username}`,
      },
      transaction
    );

    await transaction.commit();

    return {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      phone: user.phone || "",
      email: user.email || "",
      avatarUrl: user.avatar_url || "",
      orgId: user.org_id,
      orgName: "",
      roleIds: [],
      roleNames: [],
      directPermissionIds: [],
      permissionIds: [],
      permissionCodes: [],
      status: 0,
      deleteFlag: 1,
      createTime: toIso(user.create_time),
      updateTime: toIso(user.update_time),
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listOrganizationsService(filters = {}) {
  const keyword = String(filters.keyword || "").trim().toLowerCase();
  const [orgs, users] = await Promise.all([
    SysOrg.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysUser.findAll({ where: { delete_flag: 0, status: 1 } }),
  ]);

  const userNameById = new Map(users.map((item) => [item.id, item.real_name]));
  let result = orgs.map((item) => mapOrganization(item, userNameById.get(item.leader_id) || ""));

  if (keyword) {
    result = result.filter((item) =>
      [item.orgCode, item.orgName, item.contact, item.leaderName]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }

  return result;
}

export async function getOrganizationTreeService() {
  const orgs = await listOrganizationsService();
  return buildOrganizationTree(orgs);
}

export async function createOrganizationService(payload) {
  if (!payload.orgCode || !orgCodeReg.test(payload.orgCode)) {
    throw new HttpError(400, "组织编码不符合规范，请修改后重试");
  }
  if (!payload.orgName || String(payload.orgName).trim() === "") {
    throw new HttpError(400, "请完善必填信息");
  }

  const transaction = await sequelize.transaction();

  try {
    const allOrgs = await SysOrg.findAll({ where: { delete_flag: 0 }, transaction });
    if (allOrgs.some((item) => item.org_code === payload.orgCode.trim())) {
      throw new HttpError(409, "组织名称/编码已存在，请修改后重试");
    }
    if (allOrgs.some((item) => item.org_name === payload.orgName.trim())) {
      throw new HttpError(409, "组织名称/编码已存在，请修改后重试");
    }
    if (payload.parentId) {
      await ensureOrganization(payload.parentId, transaction);
      const mappedOrgs = allOrgs.map((item) => ({ id: item.id, parentId: item.parent_id }));
      if (getOrgDepth(mappedOrgs, Number(payload.parentId)) >= 5) {
        throw new HttpError(400, "组织层级最多支持5级");
      }
    }
    if (payload.leaderId) {
      const leader = await SysUser.findOne({
        where: { id: Number(payload.leaderId), delete_flag: 0, status: 1 },
        transaction,
      });
      if (!leader) throw new HttpError(400, "组织负责人需选择系统内已存在的启用用户");
    }

    const org = await SysOrg.create(
      {
        org_code: payload.orgCode.trim(),
        org_name: payload.orgName.trim(),
        parent_id: payload.parentId ? Number(payload.parentId) : null,
        leader_id: payload.leaderId ? Number(payload.leaderId) : null,
        contact: payload.contact?.trim() || "",
        create_time: now(),
        update_time: now(),
        delete_flag: 0,
      },
      { transaction }
    );

    await logOperation(
      {
        ...payload,
        operateType: "新增组织",
        targetType: "organization",
        targetId: org.id,
        operateContent: `新增组织 ${org.org_name}`,
      },
      transaction
    );

    await transaction.commit();
    return mapOrganization(org);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function updateOrganizationService(id, payload) {
  const transaction = await sequelize.transaction();

  try {
    const org = await SysOrg.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!org) throw new HttpError(404, "组织不存在");

    const allOrgs = await SysOrg.findAll({ where: { delete_flag: 0 }, transaction });
    const mappedOrgs = allOrgs.map((item) => ({ id: item.id, parentId: item.parent_id }));

    if (payload.orgCode && payload.orgCode !== org.org_code) {
      if (!orgCodeReg.test(payload.orgCode)) {
        throw new HttpError(400, "组织编码不符合规范，请修改后重试");
      }
      if (allOrgs.some((item) => item.org_code === payload.orgCode.trim() && item.id !== org.id)) {
        throw new HttpError(409, "组织名称/编码已存在，请修改后重试");
      }
      org.org_code = payload.orgCode.trim();
    }

    if (payload.orgName && payload.orgName !== org.org_name) {
      if (allOrgs.some((item) => item.org_name === payload.orgName.trim() && item.id !== org.id)) {
        throw new HttpError(409, "组织名称/编码已存在，请修改后重试");
      }
      org.org_name = payload.orgName.trim();
    }

    if (payload.parentId !== undefined) {
      ensureNoOrgCycle(mappedOrgs, org.id, payload.parentId ? Number(payload.parentId) : null);
      if (payload.parentId && getOrgDepth(mappedOrgs, Number(payload.parentId)) >= 5) {
        throw new HttpError(400, "组织层级最多支持5级");
      }
      if (payload.parentId) {
        await ensureOrganization(payload.parentId, transaction);
      }
      org.parent_id = payload.parentId ? Number(payload.parentId) : null;
    }

    if (payload.leaderId !== undefined) {
      if (payload.leaderId) {
        const leader = await SysUser.findOne({
          where: { id: Number(payload.leaderId), delete_flag: 0, status: 1 },
          transaction,
        });
        if (!leader) throw new HttpError(400, "组织负责人需选择系统内已存在的启用用户");
        org.leader_id = Number(payload.leaderId);
      } else {
        org.leader_id = null;
      }
    }

    org.contact = payload.contact?.trim() ?? org.contact;
    org.update_time = now();
    await org.save({ transaction });

    await logOperation(
      {
        ...payload,
        operateType: "编辑组织",
        targetType: "organization",
        targetId: org.id,
        operateContent: `编辑组织 ${org.org_name}`,
      },
      transaction
    );

    await transaction.commit();
    return mapOrganization(org);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function deleteOrganizationService(id, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const org = await SysOrg.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!org) throw new HttpError(404, "组织不存在");

    const [hasChildren, hasUsers] = await Promise.all([
      SysOrg.count({ where: { parent_id: org.id, delete_flag: 0 }, transaction }),
      SysUser.count({ where: { org_id: org.id, delete_flag: 0 }, transaction }),
    ]);
    if (hasChildren || hasUsers) {
      throw new HttpError(400, "该组织存在关联用户/子组织，无法删除，请先解除关联");
    }

    org.delete_flag = 1;
    org.update_time = now();
    await org.save({ transaction });

    await logOperation(
      {
        ...payload,
        operateType: "删除组织",
        targetType: "organization",
        targetId: org.id,
        operateContent: `删除组织 ${org.org_name}`,
      },
      transaction
    );

    await transaction.commit();
    return mapOrganization(org);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listRolesService(filters = {}) {
  const keyword = String(filters.keyword || "").trim().toLowerCase();
  const [roles, rolePerms, permissions, userRoles] = await Promise.all([
    SysRole.findAll({ where: { delete_flag: 0 }, order: [["id", "ASC"]] }),
    SysRolePerm.findAll(),
    SysPermission.findAll({ where: { delete_flag: 0 } }),
    SysUserRole.findAll(),
  ]);

  const permissionById = new Map(permissions.map((item) => [item.id, item]));
  const permissionIdsByRoleId = new Map();
  const userCountByRoleId = new Map();

  for (const item of rolePerms) {
    if (!permissionIdsByRoleId.has(item.role_id)) permissionIdsByRoleId.set(item.role_id, []);
    permissionIdsByRoleId.get(item.role_id).push(item.perm_id);
  }

  for (const item of userRoles) {
    userCountByRoleId.set(item.role_id, (userCountByRoleId.get(item.role_id) || 0) + 1);
  }

  let result = roles.map((role) => ({
    ...mapRole(role),
    permissionIds: permissionIdsByRoleId.get(role.id) || [],
    permissionNames: (permissionIdsByRoleId.get(role.id) || [])
      .map((item) => permissionById.get(item)?.perm_name)
      .filter(Boolean),
    boundUserCount: userCountByRoleId.get(role.id) || 0,
  }));

  if (keyword) {
    result = result.filter((item) =>
      [item.roleName, item.roleDesc].join(" ").toLowerCase().includes(keyword)
    );
  }

  return result;
}

export async function createRoleService(payload) {
  if (!payload.roleName || String(payload.roleName).trim() === "") {
    throw new HttpError(400, "请完善必填信息");
  }

  const transaction = await sequelize.transaction();

  try {
    const exists = await SysRole.findOne({
      where: { role_name: payload.roleName.trim(), delete_flag: 0 },
      transaction,
    });
    if (exists) {
      throw new HttpError(409, "角色名称已存在，请修改后重试");
    }

    const permissionIds = (payload.permissionIds || []).map(Number);
    await ensurePermissionIds(permissionIds, transaction);

    const role = await SysRole.create(
      {
        role_name: payload.roleName.trim(),
        role_desc: payload.roleDesc?.trim() || "",
        create_time: now(),
        update_time: now(),
        delete_flag: 0,
      },
      { transaction }
    );

    if (permissionIds.length) {
      await SysRolePerm.bulkCreate(
        permissionIds.map((permId) => ({
          role_id: role.id,
          perm_id: permId,
          create_time: now(),
        })),
        { transaction }
      );
    }

    await logOperation(
      {
        ...payload,
        operateType: "新增角色",
        targetType: "role",
        targetId: role.id,
        operateContent: `新增角色 ${role.role_name}`,
      },
      transaction
    );

    await transaction.commit();
    return { ...mapRole(role), permissionIds };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function updateRoleService(id, payload) {
  const transaction = await sequelize.transaction();

  try {
    const role = await SysRole.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!role) throw new HttpError(404, "角色不存在");

    if (payload.roleName && payload.roleName !== role.role_name) {
      const exists = await SysRole.findOne({
        where: {
          role_name: payload.roleName.trim(),
          delete_flag: 0,
          id: { [Op.ne]: role.id },
        },
        transaction,
      });
      if (exists) {
        throw new HttpError(409, "角色名称已存在，请修改后重试");
      }
      role.role_name = payload.roleName.trim();
    }

    const permissionIds = payload.permissionIds?.map(Number);
    await ensurePermissionIds(permissionIds || [], transaction);

    role.role_desc = payload.roleDesc?.trim() ?? role.role_desc;
    role.update_time = now();
    await role.save({ transaction });

    if (permissionIds) {
      await SysRolePerm.destroy({ where: { role_id: role.id }, transaction });
      if (permissionIds.length) {
        await SysRolePerm.bulkCreate(
          permissionIds.map((permId) => ({
            role_id: role.id,
            perm_id: permId,
            create_time: now(),
          })),
          { transaction }
        );
      }
    }

    await logOperation(
      {
        ...payload,
        operateType: "编辑角色",
        targetType: "role",
        targetId: role.id,
        operateContent: `编辑角色 ${role.role_name}`,
      },
      transaction
    );

    await transaction.commit();
    return { ...mapRole(role), permissionIds: permissionIds || undefined };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function deleteRoleService(id, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const role = await SysRole.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!role) throw new HttpError(404, "角色不存在");

    const hasUsers = await SysUserRole.count({ where: { role_id: role.id }, transaction });
    if (hasUsers) {
      throw new HttpError(400, "该角色关联了用户，无法删除，请先解除关联");
    }

    role.delete_flag = 1;
    role.update_time = now();
    await role.save({ transaction });
    await SysRolePerm.destroy({ where: { role_id: role.id }, transaction });

    await logOperation(
      {
        ...payload,
        operateType: "删除角色",
        targetType: "role",
        targetId: role.id,
        operateContent: `删除角色 ${role.role_name}`,
      },
      transaction
    );

    await transaction.commit();
    return mapRole(role);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listPermissionsService(filters = {}) {
  const keyword = String(filters.keyword || "").trim().toLowerCase();
  const permissions = await SysPermission.findAll({
    where: { delete_flag: 0 },
    order: [["id", "ASC"]],
  });

  let result = permissions.map((item) => mapPermission(item));
  if (keyword) {
    result = result.filter((item) =>
      [item.permName, item.permCode].join(" ").toLowerCase().includes(keyword)
    );
  }
  return result;
}

export async function createPermissionService(payload) {
  if (!payload.permName || !payload.permCode) {
    throw new HttpError(400, "请完善必填信息");
  }

  const transaction = await sequelize.transaction();

  try {
    const exists = await SysPermission.findOne({
      where: { perm_code: payload.permCode.trim(), delete_flag: 0 },
      transaction,
    });
    if (exists) {
      throw new HttpError(409, "权限编码已存在，请修改后重试");
    }

    await ensurePermissionParent(null, payload.parentId ? Number(payload.parentId) : null, transaction);

    const permission = await SysPermission.create(
      {
        perm_name: payload.permName.trim(),
        perm_code: payload.permCode.trim(),
        perm_type: Number(payload.permType || 1),
        parent_id: payload.parentId ? Number(payload.parentId) : null,
        create_time: now(),
        update_time: now(),
        delete_flag: 0,
      },
      { transaction }
    );

    await logOperation(
      {
        ...payload,
        operateType: "新增权限",
        targetType: "permission",
        targetId: permission.id,
        operateContent: `新增权限 ${permission.perm_code}`,
      },
      transaction
    );

    await transaction.commit();
    return mapPermission(permission);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function updatePermissionService(id, payload) {
  const transaction = await sequelize.transaction();

  try {
    const permission = await SysPermission.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!permission) throw new HttpError(404, "权限不存在");

    if (payload.permCode && payload.permCode !== permission.perm_code) {
      const exists = await SysPermission.findOne({
        where: {
          perm_code: payload.permCode.trim(),
          delete_flag: 0,
          id: { [Op.ne]: permission.id },
        },
        transaction,
      });
      if (exists) {
        throw new HttpError(409, "权限编码已存在，请修改后重试");
      }
      permission.perm_code = payload.permCode.trim();
    }

    if (payload.parentId !== undefined) {
      await ensurePermissionParent(permission.id, payload.parentId ? Number(payload.parentId) : null, transaction);
    }

    permission.perm_name = payload.permName?.trim() || permission.perm_name;
    permission.perm_type = payload.permType ? Number(payload.permType) : permission.perm_type;
    permission.parent_id =
      payload.parentId !== undefined
        ? payload.parentId
          ? Number(payload.parentId)
          : null
        : permission.parent_id;
    permission.update_time = now();
    await permission.save({ transaction });

    await logOperation(
      {
        ...payload,
        operateType: "编辑权限",
        targetType: "permission",
        targetId: permission.id,
        operateContent: `编辑权限 ${permission.perm_code}`,
      },
      transaction
    );

    await transaction.commit();
    return mapPermission(permission);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function deletePermissionService(id, payload = {}) {
  const transaction = await sequelize.transaction();

  try {
    const permission = await SysPermission.findOne({
      where: { id: Number(id), delete_flag: 0 },
      transaction,
    });
    if (!permission) throw new HttpError(404, "权限不存在");

    const [inRole, inUser, hasChildren] = await Promise.all([
      SysRolePerm.count({ where: { perm_id: permission.id }, transaction }),
      SysUserPerm.count({ where: { perm_id: permission.id }, transaction }),
      SysPermission.count({ where: { parent_id: permission.id, delete_flag: 0 }, transaction }),
    ]);
    if (inRole || inUser || hasChildren) {
      throw new HttpError(400, "该权限存在角色、用户或子权限关联，无法删除，请先解除关联");
    }

    permission.delete_flag = 1;
    permission.update_time = now();
    await permission.save({ transaction });

    await logOperation(
      {
        ...payload,
        operateType: "删除权限",
        targetType: "permission",
        targetId: permission.id,
        operateContent: `删除权限 ${permission.perm_code}`,
      },
      transaction
    );

    await transaction.commit();
    return mapPermission(permission);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function listLogsService(filters = {}) {
  const where = {};
  if (filters.operateType) where.operate_type = filters.operateType;
  if (filters.operateUser) where.operate_user = filters.operateUser;

  const logs = await SysOperationLog.findAll({
    where,
    order: [["operate_time", "DESC"]],
  });

  return logs.map((item) => mapLog(item));
}
