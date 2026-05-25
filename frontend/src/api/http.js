import axios from "axios";
import { message as antMessage } from "ant-design-vue";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";
const PERMISSION_MESSAGE = "账号无此接口请求权限";
let lastPermissionToastAt = 0;

const EXACT_ERROR_MESSAGES = {
  unauthorized: "登录状态已失效，请重新登录",
  forbidden: PERMISSION_MESSAGE,
  "validation error": "数据校验失败，请检查输入信息",
  "request failed": "请求失败，请稍后重试",
  "network error": "网络异常，请检查服务连接后重试",
  "internal server error": "系统内部错误，请稍后重试",
  "record not found": "记录不存在",
  "user not found": "用户不存在",
  "template not found": "模板不存在",
  "module not found": "模块不存在",
  "order not found": "单据不存在",
  "source record not found": "源记录不存在",
  "warning config not found": "预警配置不存在",
  "warning record not found": "预警记录不存在",
  "monthly record not found": "月结记录不存在",
  "monthly report file not found": "月结报表文件不存在",
  "authentication required": "请先登录后再操作",
  "print failed": "浏览器打印窗口打开失败，请检查浏览器是否拦截打印或弹窗后重试",
};

const INCLUDE_ERROR_MESSAGES = [
  ["duplicate entry", "数据已存在，请勿重复提交"],
  ["warehouse is invalid or disabled", "库房不存在或已停用"],
  ["material is invalid or disabled", "物资不存在或已停用"],
  ["selected material is invalid or disabled", "所选物资不存在或已停用"],
  ["supplier is invalid or disabled", "供应商不存在或已停用"],
  ["invalid or disabled", "目标数据不存在或已停用"],
  ["not found", "相关数据不存在"],
  ["cannot be empty", "存在必填项未填写，请检查后重试"],
  [" is required", "存在必填项未填写，请检查后重试"],
  ["required", "存在必填项未填写，请检查后重试"],
  ["must be at most", "输入内容超过长度限制"],
  ["must be greater than 0", "数值必须大于 0"],
  ["must be a valid date", "日期格式不正确"],
  ["does not support unified print preview yet", "当前模块暂未接入统一打印预览"],
  ["unsupported print module", "当前模块暂不支持统一打印"],
  ["print preview", "打印预览生成失败，请检查打印范围和模板配置"],
  ["print module", "打印模块配置异常，请联系管理员检查模块标识"],
  ["unsupported", "当前操作暂不支持"],
  ["not allowed", "当前状态不允许执行该操作"],
  ["current status does not allow submit", "当前状态不允许提交"],
  ["current status does not allow approval", "当前状态不允许审核通过"],
  ["current status does not allow rejection", "当前状态不允许驳回"],
  ["downstream flow and cannot be edited", "该单据已进入下游流程，不能编辑"],
  ["missing required line items", "请至少填写一条明细"],
  ["related requisition is invalid", "关联请领单不可用"],
  ["warning quantity cannot be negative", "预警库存数量不能为负数"],
  ["minimum stock cannot be greater than or equal to maximum stock", "最低库存必须小于最高库存"],
  ["warning record is already handled", "该预警记录已处理"],
  ["warehouse is already pre-closed for this month", "该库房本月已预月结"],
  ["only a pre-closed month can be cancelled", "仅已预月结月份可取消预月结"],
  ["warehouse is already closed for this month", "该库房本月已正式月结"],
  ["warehouse is already sealed", "该库房已暂封"],
  ["warehouse is not sealed", "该库房未暂封，无需解封"],
  ["unfinished business records", "存在未完成或异常业务，请先处理后再操作"],
  ["workflow for", "审批流程未配置，请先配置审批流程"],
  ["only super admin can reverse monthly close", "仅超级管理员可反月结"],
  ["only a closed month can be reversed", "仅正式月结月份可反月结"],
  ["no monthly close record can be reversed", "没有可反月结的月结记录"],
  ["only the latest closed month can be reversed", "只能反月结最近一次正式月结月份"],
  ["later business records after this monthly close", "月结后已产生后续业务，不能反月结"],
];

const TOKEN_REPLACEMENTS = {
  preClose: "预月结",
  cancelPreClose: "取消预月结",
  close: "正式月结",
  reverse: "反月结",
  unseal: "解除暂封",
  seal: "暂封",
  draft: "草稿",
  approving: "审核中",
  approved: "已审核",
  rejected: "驳回",
  cancelled: "已取消",
  completed: "已完成",
  inventorySyncError: "库存同步异常",
  success: "成功",
  failed: "失败",
  open: "待处理",
  handled: "已处理",
  valid: "有效",
  disabled: "停用",
};

function translateKnownTokens(text) {
  return Object.entries(TOKEN_REPLACEMENTS).reduce(
    (result, [token, label]) => result.replace(new RegExp(`\\b${token}\\b`, "g"), label),
    text
  );
}

function normalizeErrorMessage(message, status) {
  const text = String(message || "").trim();
  if (!text) {
    if (status === 401) return "登录状态已失效，请重新登录";
    if (status === 403) return PERMISSION_MESSAGE;
    if (status >= 500) return "系统内部错误，请稍后重试";
    return "请求失败，请稍后重试";
  }

  if (/[\u3400-\u9fff]/.test(text)) return translateKnownTokens(text);

  const lower = text.toLowerCase();
  if (status === 401) return "登录状态已失效，请重新登录";
  if (status === 403) return PERMISSION_MESSAGE;
  if (EXACT_ERROR_MESSAGES[lower]) return EXACT_ERROR_MESSAGES[lower];

  const matched = INCLUDE_ERROR_MESSAGES.find(([keyword]) => lower.includes(keyword));
  if (matched) return matched[1];
  if (status >= 500) return "系统内部错误，请稍后重试";
  return "操作失败，请检查输入后重试";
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
