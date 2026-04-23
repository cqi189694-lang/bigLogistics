import axios from "axios";
import { message as antMessage } from "ant-design-vue";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";
const PERMISSION_MESSAGE = "\u8d26\u53f7\u65e0\u6b64\u63a5\u53e3\u8bf7\u6c42\u6743\u9650";
let lastPermissionToastAt = 0;

function normalizeErrorMessage(message, status) {
  const text = String(message || "").trim();
  if (!text) {
    if (status === 401) return "登录状态已失效，请重新登录";
    if (status === 403) return PERMISSION_MESSAGE;
    if (status >= 500) return "系统内部错误，请稍后重试";
    return "请求失败，请稍后重试";
  }

  if (/[\u3400-\u9fff]/.test(text)) return text;

  const lower = text.toLowerCase();
  if (status === 401 || lower === "unauthorized") return "登录状态已失效，请重新登录";
  if (status === 403 || lower === "forbidden") return PERMISSION_MESSAGE;
  if (lower === "validation error") return "数据校验失败，请检查输入信息";
  if (lower.includes("duplicate entry")) return "数据已存在，请勿重复提交";
  if (lower === "request failed") return "请求失败，请稍后重试";
  if (lower === "network error") return "网络异常，请检查服务连接后重试";
  if (lower === "internal server error") return "系统内部错误，请稍后重试";
  if (lower === "record not found") return "记录不存在";
  if (lower === "user not found") return "用户不存在";
  if (lower === "template not found") return "模板不存在";
  if (lower === "module not found") return "模块不存在";
  if (lower === "order not found") return "单据不存在";
  if (lower === "source record not found") return "源记录不存在";
  if (lower.includes("not found")) return "相关数据不存在";
  if (lower.includes("required")) return "存在必填项未填写，请检查后重试";
  if (lower.includes("cannot be empty")) return "存在必填项未填写，请检查后重试";
  if (lower.includes("unsupported")) return "当前操作暂不支持";
  if (lower.includes("not allowed")) return "当前状态不允许执行该操作";
  if (lower.includes("disabled")) return "目标数据不存在或已停用";
  if (lower.includes("must be greater than 0")) return "数值必须大于 0";
  if (lower.includes("must be a valid date")) return "日期格式不正确";
  if (status >= 500) return "系统内部错误，请稍后重试";
  return text;
}

const http = axios.create({
  baseURL,
  timeout: 10000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("biglogistics_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => {
    if (response.config.responseType === "blob") return response;
    const body = response.data;
    if (body && body.code === 0) return body.data;
    return Promise.reject(new Error(body?.message || "Request failed"));
  },
  (error) => {
    const status = error?.response?.status;
    const backendMessage = error?.response?.data?.message;
    const requestError = new Error(
      status === 403
        ? PERMISSION_MESSAGE
        : normalizeErrorMessage(backendMessage || error?.message || "Network error", status)
    );
    requestError.status = status;

    if (status === 403) {
      requestError.silentPageError = true;
      const now = Date.now();
      if (now - lastPermissionToastAt > 800) {
        antMessage.error(PERMISSION_MESSAGE);
        lastPermissionToastAt = now;
      }
    }

    return Promise.reject(requestError);
  }
);

export function pageErrorMessage(error, fallback = "") {
  if (error?.silentPageError) return "";
  if (error?.errorFields) return "表单校验未通过，请检查必填项后重试";
  return normalizeErrorMessage(error?.message || fallback, error?.status);
}

export function isPermissionDenied(error) {
  return Boolean(error?.silentPageError || error?.status === 403);
}

export function permissionDeniedMessage(error) {
  return isPermissionDenied(error) ? PERMISSION_MESSAGE : "";
}

export default http;
