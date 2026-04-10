import { Op } from "sequelize";
import models from "../models/index.js";

const { SysUser, SysOrg, SysUserRole, SysRole } = models;

function toIso(value) {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

async function enrichUsers(users) {
  if (!users.length) return [];

  const orgIds = [...new Set(users.map((user) => user.org_id).filter(Boolean))];
  const orgs = await SysOrg.findAll({ where: { id: orgIds, delete_flag: 0 } });
  const orgNameById = new Map(orgs.map((org) => [org.id, org.org_name]));

  const bindings = await SysUserRole.findAll({
    where: { user_id: users.map((user) => user.id) },
    include: [{ model: SysRole, as: "role", where: { delete_flag: 0 }, required: false }],
  });

  const roleNamesByUserId = new Map();
  for (const binding of bindings) {
    if (!roleNamesByUserId.has(binding.user_id)) roleNamesByUserId.set(binding.user_id, []);
    if (binding.role) roleNamesByUserId.get(binding.user_id).push(binding.role.role_name);
  }

  return users.map((user) => ({
    id: user.id,
    username: user.username,
    password: user.password,
    realName: user.real_name,
    phone: user.phone || "",
    email: user.email || "",
    orgName: orgNameById.get(user.org_id) || "",
    roleNames: roleNamesByUserId.get(user.id) || [],
    status: user.status,
    deleteFlag: user.delete_flag,
    createTime: toIso(user.create_time),
    updateTime: toIso(user.update_time),
  }));
}

export async function listUsers(filters = {}) {
  const users = await SysUser.findAll({
    where: { delete_flag: 0, ...(filters.status !== undefined && filters.status !== "" ? { status: Number(filters.status) } : {}) },
    order: [["id", "ASC"]],
  });
  const enriched = await enrichUsers(users);
  const keyword = String(filters.keyword || "").trim().toLowerCase();

  if (!keyword) return enriched;
  return enriched.filter((user) =>
    [user.username, user.realName, user.phone, user.email, user.orgName]
      .join(" ")
      .toLowerCase()
      .includes(keyword)
  );
}

export async function getUserById(id) {
  const user = await SysUser.findOne({ where: { id: Number(id), delete_flag: 0 } });
  if (!user) return null;
  const [result] = await enrichUsers([user]);
  return result || null;
}

export async function findUserByUsername(username, excludeId = null) {
  const user = await SysUser.findOne({
    where: {
      username,
      delete_flag: 0,
      ...(excludeId === null ? {} : { id: { [Op.ne]: Number(excludeId) } }),
    },
  });
  return user || null;
}

export async function createUser() {
  throw new Error("userRepository.createUser 已弃用，请改用 adminService/createUserService");
}

export async function updateUser() {
  throw new Error("userRepository.updateUser 已弃用，请改用 adminService/updateUserService");
}

export async function setUserStatus() {
  throw new Error("userRepository.setUserStatus 已弃用，请改用 adminService/setUserStatusService");
}

export async function resetUserPassword() {
  throw new Error("userRepository.resetUserPassword 已弃用，请改用 adminService/resetPasswordService");
}

export async function softDeleteUser() {
  throw new Error("userRepository.softDeleteUser 已弃用，请改用 adminService/deleteUserService");
}
