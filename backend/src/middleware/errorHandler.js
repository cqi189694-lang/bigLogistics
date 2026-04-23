import { fail } from "../utils/response.js";

function normalizeErrorMessage(err, status) {
  const rawMessage = String(err?.message || "").trim();
  if (!rawMessage) {
    if (status === 401) return "登录状态已失效，请重新登录";
    if (status === 403) return "当前账号无权限执行该操作";
    if (status >= 500) return "系统内部错误，请稍后重试";
    return "请求失败，请稍后重试";
  }

  if (/[\u3400-\u9fff]/.test(rawMessage)) return rawMessage;

  const lower = rawMessage.toLowerCase();
  if (err?.name === "SequelizeUniqueConstraintError" || lower.includes("duplicate entry")) {
    return "数据已存在，请勿重复提交";
  }
  if (lower === "validation error") return "数据校验失败，请检查输入信息";
  if (lower === "request failed") return "请求失败，请稍后重试";
  if (lower === "network error") return "网络异常，请检查服务连接后重试";
  if (lower === "internal server error") return "系统内部错误，请稍后重试";
  if (lower.includes("not found")) return "相关数据不存在";
  if (lower.includes("required") || lower.includes("cannot be empty")) return "存在必填项未填写，请检查后重试";
  if (lower.includes("unsupported")) return "当前操作暂不支持";
  if (lower.includes("not allowed")) return "当前状态不允许执行该操作";
  if (lower.includes("disabled")) return "目标数据不存在或已停用";
  if (status === 401) return "登录状态已失效，请重新登录";
  if (status === 403) return "当前账号无权限执行该操作";
  if (status >= 500) return "系统内部错误，请稍后重试";
  return rawMessage;
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = normalizeErrorMessage(err, status);
  const details = err.details || null;

  if (status >= 500) {
    console.error("[ERROR]", err);
  }

  res.status(status).json(fail(message, status, details));
}
