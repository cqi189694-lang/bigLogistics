const OPERATE_TYPE_LABELS = {
  seed: "初始化",
  login: "登录",
  logout: "退出登录",
  create: "新增",
  update: "编辑",
  delete: "删除",
  remove: "删除",
  submit: "提交",
  approve: "审核通过",
  reject: "驳回",
  cancel: "取消",
  export: "导出",
  import: "导入",
  print: "打印",
  preview: "预览",
  query: "查询",
  resetPassword: "重置密码",
  batchResetPassword: "批量重置密码",
  enable: "启用",
  disable: "禁用",
  warningConfig: "保存库存预警配置",
  deleteWarningConfig: "删除库存预警配置",
  stockWarningNotify: "库存预警通知",
  deleteWarningRecord: "删除库存预警记录",
  autoUnseal: "库房自动解封",
  monthlyAction: "库房月结操作",
  workflowTimeoutReminder: "审批超时提醒",
  createPurchaseOrder: "新增采购单",
  createRequisition: "新增请领单",
  createStockIn: "新增入库单",
  createStockOut: "新增出库单",
  createStockCheck: "新增盘点单",
  createReturnOrder: "新增退货单",
  createLossOrder: "新增报损单",
  createOverflowOrder: "新增报溢单",
  updateOrder: "编辑单据",
  deleteOrder: "删除单据",
  submitOrder: "提交单据",
  approveOrder: "审核通过",
  rejectOrder: "驳回单据",
  templateCreate: "模板新建",
  templateUpdate: "模板更新",
  templateSetDefault: "设为默认模板",
  templateDelete: "模板删除",
};

const TARGET_TYPE_LABELS = {
  user: "用户",
  users: "用户",
  sys_user: "用户",
  organization: "组织",
  organizations: "组织",
  org: "组织",
  sys_org: "组织",
  role: "角色",
  roles: "角色",
  sys_role: "角色",
  permission: "权限",
  permissions: "权限",
  sys_permission: "权限",
  business: "业务单据",
  purchase: "采购单",
  requisition: "请领单",
  stockIn: "入库单",
  stockOut: "出库单",
  stockCheck: "盘点单",
  returnOrder: "退货单",
  lossOrder: "报损单",
  overflowOrder: "报溢单",
  warehouse: "库房",
  stockWarningRecord: "库存预警记录",
  warningConfig: "库存预警配置",
  approvalTimeout: "审批超时",
  system: "系统",
  material: "物资",
  category: "分类",
  supplier: "供应商",
  report: "报表",
  template: "模板",
  print: "打印",
};

const VALUE_LABELS = {
  true: "是",
  false: "否",
  success: "成功",
  failed: "失败",
  error: "异常",
  pending: "待处理",
  handled: "已处理",
  open: "待处理",
  close: "正式月结",
  preClose: "预月结",
  reverse: "反月结",
  all: "全部",
  current: "当前页",
  currentPage: "当前页",
  selected: "已选记录",
  excel: "Excel",
  pdf: "PDF",
  portrait: "纵向",
  landscape: "横向",
  narrow: "窄边距",
  normal: "标准边距",
  wide: "宽边距",
  system: "系统",
  sms: "短信",
  low: "低库存",
  high: "超上限",
  "auto-unseal": "自动解封",
  approved: "已通过",
  rejected: "已驳回",
  pass: "通过",
  serial: "串行",
  parallel: "并行",
  valid: "有效",
  disabled: "已停用",
  delivered: "已送达",
  unread: "未读",
  read: "已读",
  pending_gateway: "待短信网关发送",
  "report-removed": "已删除报表",
  "report-missing": "未找到报表",
  fromRequisition: "来自请领单",
};

const DETAIL_KEY_LABELS = {
  reportType: "报表类型",
  moduleKey: "模块",
  requestedModuleKey: "请求模块",
  moduleLabel: "模块名称",
  action: "操作",
  format: "格式",
  scope: "范围",
  fileName: "文件名",
  rowCount: "行数",
  filters: "筛选条件",
  operator: "操作人",
  ipAddress: "IP 地址",
  operateResult: "操作结果",
  templateId: "模板 ID",
  templateKey: "模板标识",
  templateName: "模板名称",
  ids: "记录 ID",
  orderId: "单据 ID",
  orderIds: "单据 ID",
  targetType: "对象类型",
  targetId: "对象 ID",
  approvalId: "审批记录 ID",
  approvalNode: "审批节点",
  approvalMode: "审批方式",
  approvalResult: "审批结果",
  approvalTime: "审批时间",
  approvalTimeLimit: "审批时限",
  approver: "审批人",
  nodeOrder: "节点序号",
  nodeName: "节点名称",
  timeoutReminded: "已超时提醒",
  timeoutRemindTime: "超时提醒时间",
  orientation: "打印方向",
  paperSize: "纸张",
  margin: "页边距",
  copies: "份数",
  printerName: "打印机",
  userAgent: "浏览器标识",
  remark: "备注",
  startDate: "开始日期",
  endDate: "结束日期",
  warehouse: "库房",
  warehouseCode: "库房编码",
  warehouseName: "库房名称",
  material: "物资",
  materialCode: "物资编码",
  materialName: "物资名称",
  documentStatus: "单据状态",
  inventoryStatus: "库存状态",
  invoiceType: "发票类型",
  temporaryStatus: "暂估状态",
  materialCategory: "物资分类",
  stockMovementType: "库存流向",
  notificationId: "通知 ID",
  notifyChannel: "通知方式",
  deliveryStatus: "送达状态",
  warningType: "预警类型",
  currentQty: "当前库存",
  minQty: "库存下限",
  maxQty: "库存上限",
  month: "月份",
  operateTime: "操作时间",
  generatedAt: "生成时间",
  useSystemDefault: "使用系统默认模板",
};

const IDENTIFIER_TOKEN_LABELS = {
  workflow: "审批流",
  timeout: "超时",
  reminder: "提醒",
  approval: "审批",
  approve: "审核",
  approved: "已通过",
  reject: "驳回",
  rejected: "已驳回",
  order: "单据",
  orders: "单据",
  purchase: "采购",
  requisition: "请领",
  stock: "库存",
  in: "入库",
  out: "出库",
  check: "盘点",
  return: "退货",
  loss: "报损",
  overflow: "报溢",
  warning: "预警",
  notify: "通知",
  notification: "通知",
  config: "配置",
  record: "记录",
  monthly: "月结",
  action: "操作",
  auto: "自动",
  unseal: "解封",
  template: "模板",
  create: "新增",
  update: "编辑",
  delete: "删除",
  submit: "提交",
  target: "对象",
  type: "类型",
  id: "ID",
  key: "标识",
  name: "名称",
  status: "状态",
  result: "结果",
  time: "时间",
  limit: "时限",
  node: "节点",
  approver: "审批人",
  mode: "方式",
  system: "系统",
  default: "默认",
  source: "来源",
  channel: "方式",
  delivery: "送达",
  current: "当前",
  min: "最小",
  max: "最大",
  quantity: "数量",
  qty: "数量",
  amount: "金额",
  date: "日期",
  user: "用户",
  actor: "操作人",
  operator: "操作人",
  material: "物资",
  warehouse: "库房",
  category: "分类",
  supplier: "供应商",
  report: "报表",
  print: "打印",
  module: "模块",
  label: "名称",
  scope: "范围",
};

function hasChinese(value) {
  return /[\u3400-\u9fff]/.test(String(value || ""));
}

function labelFromMap(map, value) {
  const text = String(value || "").trim();
  return map[text] || map[text.toLowerCase()] || "";
}

function identifierTokens(value) {
  return String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function identifierLabel(value) {
  const text = String(value || "").trim();
  if (!text || hasChinese(text)) return "";
  const direct =
    labelFromMap(OPERATE_TYPE_LABELS, text) ||
    labelFromMap(TARGET_TYPE_LABELS, text) ||
    labelFromMap(VALUE_LABELS, text) ||
    labelFromMap(DETAIL_KEY_LABELS, text);
  if (direct) return direct;

  const tokens = identifierTokens(text);
  if (!tokens.length || tokens.some((token) => !IDENTIFIER_TOKEN_LABELS[token.toLowerCase()])) {
    return "";
  }
  return tokens.map((token) => IDENTIFIER_TOKEN_LABELS[token.toLowerCase()]).join("");
}

function fallbackText(value) {
  const text = String(value || "").trim();
  if (!text) return "-";
  return hasChinese(text) ? text : identifierLabel(text) || text;
}

export function formatIpAddress(value) {
  const text = String(value || "").trim();
  if (!text) return "-";
  if (text === "::1") return "127.0.0.1";
  if (text.startsWith("::ffff:")) return text.slice("::ffff:".length);
  return text;
}

function parseJsonObject(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || !["{", "["].includes(text[0])) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function logOperateTypeLabel(value) {
  return labelFromMap(OPERATE_TYPE_LABELS, value) || fallbackText(value);
}

export function logTargetTypeLabel(value) {
  return labelFromMap(TARGET_TYPE_LABELS, value) || fallbackText(value);
}

export function logValueLabel(value) {
  if (value === undefined || value === null || value === "") return "-";
  if (Array.isArray(value)) return value.map(logValueLabel).join("、");
  if (typeof value === "object") return formatLogDetail(value);
  return labelFromMap(VALUE_LABELS, value) || fallbackText(value);
}

export function formatLogTarget(record = {}) {
  const target = logTargetTypeLabel(record.targetType);
  const targetId = record.targetId === undefined || record.targetId === null || record.targetId === "" ? "" : record.targetId;
  if (!targetId) return target;
  if (target === "-") return String(targetId);
  return `${target} ${targetId}`;
}

export function formatLogContent(content, record = {}) {
  if (content === undefined || content === null || content === "") return "-";
  const parsed = parseJsonObject(content);
  if (parsed) return formatLogDetail(parsed);

  const text = String(content).trim();
  if (!text) return "-";
  if (hasChinese(text)) return text;
  if (text === "seed data") return "初始化数据";

  const parts = text.split(":").filter(Boolean);
  if (record.operateType === "monthlyAction" && parts.length >= 2) {
    return `库房 ${parts[0]}，执行${logValueLabel(parts[1])}`;
  }
  if (["warningConfig", "deleteWarningConfig"].includes(record.operateType) && parts.length >= 2) {
    return `物资 ${parts[0]}，库房 ${parts[1]}`;
  }
  if (record.operateType === "stockWarningNotify" && parts.length >= 7) {
    return `来源 ${logValueLabel(parts[0])}，通知方式 ${logValueLabel(parts[1])}，物资 ${parts[3]}，库房 ${parts[4]}，预警类型 ${logValueLabel(parts[5])}，当前库存 ${parts[6]}`;
  }
  if (record.operateType === "autoUnseal" && parts.length >= 2) {
    return `库房 ${parts[0]} ${logValueLabel(parts[1])}`;
  }

  return logValueLabel(text);
}

export function formatLogDetail(detail) {
  const parsed = parseJsonObject(detail);
  const value = parsed || detail;
  if (!value) return "-";
  if (typeof value === "string") return logValueLabel(value);
  if (Array.isArray(value)) return value.map(logValueLabel).join("、") || "-";
  if (typeof value !== "object") return logValueLabel(value);

  const items = Object.entries(value)
    .filter(([, itemValue]) => itemValue !== undefined && itemValue !== null && itemValue !== "")
    .map(([key, itemValue]) => {
      const displayKey = labelFromMap(DETAIL_KEY_LABELS, key) || identifierLabel(key) || key;
      const displayValue = key === "ipAddress" ? formatIpAddress(itemValue) : logValueLabel(itemValue);
      return `${displayKey}：${displayValue}`;
    });

  return items.length ? items.join("；") : "-";
}
