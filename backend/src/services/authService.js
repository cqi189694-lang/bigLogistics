import crypto from "crypto";
import models from "../models/index.js";

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const AUTH_SECRET = process.env.AUTH_SECRET || "biglogistics-dev-secret";
const DEFAULT_PASSWORD = "123456a";
const STRONG_PASSWORD_REG = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,20}$/;
const MAX_AVATAR_LENGTH = 700000;
const AVATAR_DATA_URL_REG = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i;

function hashPassword(password) {
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

function signPayload(payload) {
  return crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
}

function createToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      userId: user.id,
      username: user.username,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString("base64url");

  return `${payload}.${signPayload(payload)}`;
}

function verifyToken(token) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature || signPayload(payload) !== signature) {
    const error = new Error("登录状态无效，请重新登录");
    error.status = 401;
    throw error;
  }

  const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  if (!data.exp || data.exp < Date.now()) {
    const error = new Error("登录状态已过期，请重新登录");
    error.status = 401;
    throw error;
  }

  return data;
}

function normalizeAvatarUrl(value) {
  const avatarUrl = String(value || "").trim();
  if (!avatarUrl) return "";

  const isDataUrl = AVATAR_DATA_URL_REG.test(avatarUrl);
  const isRemoteUrl = /^https?:\/\/[^\s]+$/i.test(avatarUrl);
  if (!isDataUrl && !isRemoteUrl) {
    const error = new Error("头像格式仅支持 JPG、PNG、WebP 图片");
    error.status = 400;
    throw error;
  }

  if (avatarUrl.length > MAX_AVATAR_LENGTH) {
    const error = new Error("头像图片过大，请压缩后重新上传");
    error.status = 400;
    throw error;
  }

  return avatarUrl;
}

async function buildAuthUser(user) {
  const [org, userRoles, directPerms] = await Promise.all([
    models.SysOrg.findByPk(user.org_id),
    models.SysUserRole.findAll({
      where: { user_id: user.id },
      include: [{ model: models.SysRole, as: "role" }],
    }),
    models.SysUserPerm.findAll({
      where: { user_id: user.id },
      include: [{ model: models.SysPermission, as: "permission" }],
    }),
  ]);

  const roles = userRoles
    .map((item) => item.role)
    .filter(Boolean)
    .map((role) => ({
      id: role.id,
      name: role.role_name,
      description: role.role_desc,
    }));

  const roleIds = roles.map((role) => role.id);
  const rolePerms = roleIds.length
    ? await models.SysRolePerm.findAll({
        where: { role_id: roleIds },
        include: [{ model: models.SysPermission, as: "permission" }],
      })
    : [];

  const permissionMap = new Map();
  [...rolePerms, ...directPerms].forEach((item) => {
    const permission = item.permission;
    if (permission && permission.delete_flag === 0) {
      permissionMap.set(permission.perm_code, {
        id: permission.id,
        name: permission.perm_name,
        code: permission.perm_code,
        type: permission.perm_type,
      });
    }
  });

  const permissions = Array.from(permissionMap.values());

  return {
    id: user.id,
    username: user.username,
    realName: user.real_name,
    phone: user.phone,
    email: user.email,
    avatarUrl: user.avatar_url || "",
    orgId: user.org_id,
    orgName: org?.org_name || "",
    status: user.status,
    roles,
    permissions,
    permissionCodes: permissions.map((item) => item.code),
    forceChangePassword: user.password === hashPassword(DEFAULT_PASSWORD) ? 1 : 0,
  };
}

export async function loginService({ username, password }) {
  if (!username || !password) {
    const error = new Error("请输入账号和密码");
    error.status = 400;
    throw error;
  }

  const user = await models.SysUser.findOne({
    where: { username, delete_flag: 0 },
  });

  if (!user || user.password !== hashPassword(password)) {
    const error = new Error("账号或密码错误");
    error.status = 401;
    throw error;
  }

  if (user.status !== 1) {
    const error = new Error("账号已被禁用");
    error.status = 403;
    throw error;
  }

  return {
    token: createToken(user),
    user: await buildAuthUser(user),
  };
}

export async function currentUserService(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = verifyToken(token);
  const user = await models.SysUser.findOne({
    where: { id: payload.userId, delete_flag: 0, status: 1 },
  });

  if (!user) {
    const error = new Error("登录用户不存在或已停用");
    error.status = 401;
    throw error;
  }

  return buildAuthUser(user);
}

export async function changePasswordService(req, payload = {}) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const authPayload = verifyToken(token);
  const oldPassword = String(payload.oldPassword || "");
  const newPassword = String(payload.newPassword || "");

  if (!oldPassword || !newPassword) {
    const error = new Error("请输入原密码和新密码");
    error.status = 400;
    throw error;
  }

  if (!STRONG_PASSWORD_REG.test(newPassword)) {
    const error = new Error("新密码需为 8-20 位，并同时包含字母、数字和特殊字符");
    error.status = 400;
    throw error;
  }

  if (oldPassword === newPassword) {
    const error = new Error("新密码不能与原密码相同");
    error.status = 400;
    throw error;
  }

  const user = await models.SysUser.findOne({
    where: { id: authPayload.userId, delete_flag: 0, status: 1 },
  });

  if (!user) {
    const error = new Error("登录用户不存在或已停用");
    error.status = 401;
    throw error;
  }

  if (user.password !== hashPassword(oldPassword)) {
    const error = new Error("原密码不正确");
    error.status = 400;
    throw error;
  }

  user.password = hashPassword(newPassword);
  user.update_time = new Date();
  await user.save();

  return { changed: true };
}

export async function updateProfileService(req, payload = {}) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const authPayload = verifyToken(token);
  const realName = String(payload.realName || "").trim();
  const phone = String(payload.phone || "").trim();
  const email = String(payload.email || "").trim();
  const shouldUpdateAvatar = Object.prototype.hasOwnProperty.call(payload, "avatarUrl");
  const avatarUrl = shouldUpdateAvatar ? normalizeAvatarUrl(payload.avatarUrl) : "";

  if (!realName || !phone || !email) {
    const error = new Error("请完善姓名、手机号和邮箱");
    error.status = 400;
    throw error;
  }

  if (!/^1\d{10}$/.test(phone)) {
    const error = new Error("请输入合法手机号");
    error.status = 400;
    throw error;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const error = new Error("请输入合法邮箱");
    error.status = 400;
    throw error;
  }

  const user = await models.SysUser.findOne({
    where: { id: authPayload.userId, delete_flag: 0, status: 1 },
  });

  if (!user) {
    const error = new Error("登录用户不存在或已停用");
    error.status = 401;
    throw error;
  }

  user.real_name = realName;
  user.phone = phone;
  user.email = email;
  if (shouldUpdateAvatar) user.avatar_url = avatarUrl;
  user.update_time = new Date();
  await user.save();

  return buildAuthUser(user);
}
