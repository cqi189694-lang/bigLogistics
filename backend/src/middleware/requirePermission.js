import { currentUserService } from "../services/authService.js";

function normalizeCodes(codes) {
  if (!codes) return [];
  return Array.isArray(codes) ? codes.filter(Boolean) : [codes];
}

export function requirePermission(codes = []) {
  const requiredCodes = normalizeCodes(codes);

  return async function permissionMiddleware(req, res, next) {
    try {
      const user = await currentUserService(req);
      const isSuperAdmin = user.roles.some((role) => Number(role.id) === 1);
      const hasRequiredPermission =
        requiredCodes.length === 0 ||
        requiredCodes.some((code) => user.permissionCodes.includes(code));

      if (isSuperAdmin || hasRequiredPermission) {
        req.currentUser = user;
        next();
        return;
      }

      const error = new Error("无权限执行该操作");
      error.status = 403;
      next(error);
    } catch (error) {
      next(error);
    }
  };
}

export function requireAuth() {
  return requirePermission();
}
