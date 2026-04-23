import { Op } from "sequelize";
import models from "../models/index.js";

const {
  AccountingPeriod,
  AppModuleTemplate,
  BaseDictionary,
  DepartmentMaterialApply,
  EnterpriseArchive,
  FirstWarehouseArchive,
  FirstWarehouseCheckMain,
  FirstWarehouseInbound,
  FirstWarehouseLossMain,
  FirstWarehouseOutbound,
  FirstWarehouseOverplusMain,
  FirstWarehouseReturnMain,
  MaterialArchive,
  MaterialCategory,
  MaterialSupplierCatalog,
  ProcurementOrder,
  ReportOperationLog,
  ReportPrintTemplate,
  StockWarningRecord,
  SysOperationLog,
  SysOrg,
  SysRole,
  SysUser,
  WarehouseCheckReport,
  WarehouseMonthlyRecord,
} = models;

const DONE_STATUSES = ["approved", "completed", "success", "closed", "已审核", "已完成", "已关闭"];

const REVIEW_STATUSES = ["approving", "pending"];
const ABNORMAL_STATUSES = ["rejected", "inventorySyncError"];

const BUSINESS_MODULES = [
  { key: "purchase", label: "采购订单", model: ProcurementOrder, statusField: "order_status", dateField: "create_time" },
  { key: "requisition", label: "科室请领", model: DepartmentMaterialApply, statusField: "apply_status", dateField: "create_time" },
  { key: "stockIn", label: "一级库入库", model: FirstWarehouseInbound, statusField: "inbound_status", dateField: "create_time" },
  { key: "stockOut", label: "一级库出库", model: FirstWarehouseOutbound, statusField: "outbound_status", dateField: "create_time" },
  { key: "stockCheck", label: "一级库盘点", model: FirstWarehouseCheckMain, statusField: "check_status", dateField: "create_time" },
  { key: "returnOrder", label: "一级库退货", model: FirstWarehouseReturnMain, statusField: "return_status", dateField: "create_time" },
  { key: "lossOrder", label: "一级库报损", model: FirstWarehouseLossMain, statusField: "loss_status", dateField: "create_time" },
  { key: "overflowOrder", label: "一级库报溢", model: FirstWarehouseOverplusMain, statusField: "overflow_status", dateField: "create_time" },
];

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function addMonths(date, months) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function addYears(date, years) {
  const result = new Date(date);
  result.setFullYear(result.getFullYear() + years);
  return result;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatMonth(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function formatYear(date) {
  return String(date.getFullYear());
}

function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function activeWhere(extra = {}) {
  return { delete_flag: 0, ...extra };
}

function timeRangeWhere(field, start, end, extra = {}, withDeleteFlag = true) {
  const where = {
    ...extra,
    [field]: {
      [Op.gte]: start,
      [Op.lt]: end,
    },
  };
  return withDeleteFlag ? activeWhere(where) : where;
}

async function countActive(model, extra = {}) {
  return model.count({ where: activeWhere(extra) });
}

async function countByTime(model, field, start, end, extra = {}, withDeleteFlag = true) {
  return model.count({ where: timeRangeWhere(field, start, end, extra, withDeleteFlag) });
}

function getTrendBuckets(range) {
  const normalizedRange = ["年", "月", "日"].includes(range) ? range : "日";
  const today = startOfDay(new Date());

  if (normalizedRange === "年") {
    const firstYear = new Date(today.getFullYear() - 4, 0, 1);
    return {
      range: normalizedRange,
      startDate: formatYear(firstYear),
      endDate: formatYear(today),
      buckets: Array.from({ length: 5 }, (_, index) => {
        const start = addYears(firstYear, index);
        return { label: formatYear(start), start, end: addYears(start, 1) };
      }),
    };
  }

  if (normalizedRange === "月") {
    const firstMonth = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    return {
      range: normalizedRange,
      startDate: formatMonth(firstMonth),
      endDate: formatMonth(today),
      buckets: Array.from({ length: 12 }, (_, index) => {
        const start = addMonths(firstMonth, index);
        return { label: formatMonth(start), start, end: addMonths(start, 1) };
      }),
    };
  }

  const firstDay = addDays(today, -30);
  return {
    range: normalizedRange,
    startDate: formatDate(firstDay),
    endDate: formatDate(today),
    buckets: Array.from({ length: 31 }, (_, index) => {
      const start = addDays(firstDay, index);
      return { label: formatDate(start), start, end: addDays(start, 1) };
    }),
  };
}

function pendingWhere(statusField) {
  return activeWhere({
    [statusField]: {
      [Op.notIn]: DONE_STATUSES,
    },
  });
}

async function getBusinessModuleStats() {
  return Promise.all(
    BUSINESS_MODULES.map(async (item) => {
      const [total, pending, todayCreated] = await Promise.all([
        countActive(item.model),
        item.model.count({ where: pendingWhere(item.statusField) }),
        countByTime(item.model, item.dateField, startOfDay(new Date()), addDays(startOfDay(new Date()), 1)),
      ]);
      return { key: item.key, label: item.label, total, pending, todayCreated };
    })
  );
}

async function countBusinessByStatuses(statuses) {
  const counts = await Promise.all(
    BUSINESS_MODULES.map((item) =>
      item.model.count({
        where: activeWhere({
          [item.statusField]: {
            [Op.in]: statuses,
          },
        }),
      })
    )
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

async function getBusinessStatusTracking() {
  const [reviewPending, completed, abnormal] = await Promise.all([
    countBusinessByStatuses(REVIEW_STATUSES),
    countBusinessByStatuses(DONE_STATUSES),
    countBusinessByStatuses(ABNORMAL_STATUSES),
  ]);
  return { reviewPending, completed, abnormal };
}

async function countBusinessInRange(start, end) {
  const counts = await Promise.all(
    BUSINESS_MODULES.map((item) => countByTime(item.model, item.dateField, start, end))
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

async function getTrend(range) {
  const { buckets, ...meta } = getTrendBuckets(range);
  const points = await Promise.all(
    buckets.map(async (bucket) => {
      const [businessCount, warningCount] = await Promise.all([
        countBusinessInRange(bucket.start, bucket.end),
        countByTime(StockWarningRecord, "warning_time", bucket.start, bucket.end, {}, false),
      ]);
      return { date: bucket.label, businessCount, warningCount };
    })
  );
  return { ...meta, points };
}

async function getLatestLogin(ipAddress) {
  const latestLog = await SysOperationLog.findOne({ order: [["operate_time", "DESC"]] });
  return {
    userName: latestLog?.operate_user || "system",
    ip: latestLog?.ip_address || ipAddress || "-",
    lastLogin: latestLog?.operate_time ? formatDateTime(latestLog.operate_time) : "-",
  };
}

export async function getDashboardOverview({ range = "日", ipAddress = "" } = {}) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = addMonths(monthStart, 1);

  const [
    materialCount,
    supplierCount,
    manufacturerCount,
    categoryCount,
    catalogCount,
    warehouseArchiveCount,
    dictionaryCount,
    periodCount,
    operationModules,
    warningOpenCount,
    warningMonthCount,
    monthlyRecordCount,
    checkReportCount,
    abnormalCheckCount,
    reportTemplateCount,
    reportLogsToday,
    reportLogsMonth,
    userCount,
    activeUserCount,
    orgCount,
    roleCount,
    systemLogsToday,
    loginInfo,
    trend,
    statusTracking,
  ] = await Promise.all([
    countActive(MaterialArchive),
    countActive(EnterpriseArchive, { enterprise_type: "supplier" }),
    countActive(EnterpriseArchive, { enterprise_type: "manufacturer" }),
    countActive(MaterialCategory),
    countActive(MaterialSupplierCatalog),
    countActive(FirstWarehouseArchive),
    countActive(BaseDictionary),
    countActive(AccountingPeriod),
    getBusinessModuleStats(),
    StockWarningRecord.count({
      where: {
        [Op.or]: [{ warning_status: { [Op.ne]: "handled" } }, { warning_status: null }],
      },
    }),
    countByTime(StockWarningRecord, "warning_time", monthStart, nextMonthStart, {}, false),
    WarehouseMonthlyRecord.count({ where: { operate_time: { [Op.gte]: monthStart, [Op.lt]: nextMonthStart } } }),
    WarehouseCheckReport.count({ where: { create_time: { [Op.gte]: monthStart, [Op.lt]: nextMonthStart } } }),
    WarehouseCheckReport.count({
      where: {
        create_time: { [Op.gte]: monthStart, [Op.lt]: nextMonthStart },
        abnormal_count: { [Op.gt]: 0 },
      },
    }),
    ReportPrintTemplate.count({ where: activeWhere() }),
    countByTime(ReportOperationLog, "operate_time", todayStart, tomorrowStart, {}, false),
    countByTime(ReportOperationLog, "operate_time", monthStart, nextMonthStart, {}, false),
    countActive(SysUser),
    countActive(SysUser, { status: 1 }),
    countActive(SysOrg),
    countActive(SysRole),
    countByTime(SysOperationLog, "operate_time", todayStart, tomorrowStart, {}, false),
    getLatestLogin(ipAddress),
    getTrend(range),
    getBusinessStatusTracking(),
  ]);

  const totalBusiness = operationModules.reduce((sum, item) => sum + item.total, 0);
  const pendingBusiness = operationModules.reduce((sum, item) => sum + item.pending, 0);
  const todayBusiness = operationModules.reduce((sum, item) => sum + item.todayCreated, 0);

  return {
    generatedAt: now.toISOString(),
    loginInfo,
    summary: {
      materialCount,
      pendingBusiness,
      warningOpenCount,
      reportTemplateCount,
    },
    masterData: {
      materialCount,
      supplierCount,
      manufacturerCount,
      categoryCount,
      catalogCount,
      warehouseArchiveCount,
      dictionaryCount,
      periodCount,
    },
    operations: {
      totalBusiness,
      pendingBusiness,
      todayBusiness,
      modules: operationModules,
      statusTracking,
    },
    warehouse: {
      warehouseArchiveCount,
      monthlyRecordCount,
      checkReportCount,
      abnormalCheckCount,
      warningOpenCount,
      warningMonthCount,
    },
    reports: {
      reportTemplateCount,
      reportLogsToday,
      reportLogsMonth,
    },
    system: {
      userCount,
      activeUserCount,
      orgCount,
      roleCount,
      systemLogsToday,
    },
    trend,
  };
}
