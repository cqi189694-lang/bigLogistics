<template>
  <div class="dashboard-page">
    <section class="dashboard-top-grid">
      <article v-for="card in topCards" :key="card.title" class="dashboard-stat-card">
        <div class="dashboard-stat-card__title">{{ card.title }}</div>
        <div class="dashboard-stat-card__value">
          {{ card.value }}<span>{{ card.unit }}</span>
        </div>
        <div class="dashboard-stat-card__footer">
          <span>{{ card.note }}</span>
        </div>
        <component :is="card.icon" class="dashboard-stat-card__icon" />
      </article>

      <article class="dashboard-welcome-card">
        <div class="dashboard-welcome-card__body">
          <h2>大后勤系统看板</h2>
          <ul>
            <li>当前用户：{{ dashboard.loginInfo.userName || accountName }}</li>
            <li>登录 IP：{{ dashboard.loginInfo.ip }}</li>
            <li>最近操作时间：{{ formatDateTime(dashboard.loginInfo.lastLogin) }}</li>
            <li>聚焦待办、库房风险和报表输出</li>
          </ul>
          <div v-if="quickLinks.length" class="dashboard-quick-actions">
            <RouterLink v-for="item in quickLinks" :key="item.to" :to="item.to">
              {{ item.label }}
            </RouterLink>
          </div>
        </div>
      </article>
    </section>

    <section class="dashboard-panel">
      <div class="dashboard-section-head">
        <h3>业务作业概况</h3>
        <RouterLink :to="sectionEntryMap.operations" class="dashboard-inline-link">进入业务作业</RouterLink>
      </div>
      <div class="dashboard-business-summary">
        <div>
          <span>业务单据总数</span>
          <strong>{{ formatNumber(dashboard.operations.totalBusiness) }}<small>单</small></strong>
        </div>
        <div>
          <span>待处理单据</span>
          <strong>{{ formatNumber(dashboard.operations.pendingBusiness) }}<small>单</small></strong>
        </div>
        <div>
          <span>今日新增单据</span>
          <strong>{{ formatNumber(dashboard.operations.todayBusiness) }}<small>单</small></strong>
        </div>
      </div>
      <div class="dashboard-module-grid">
        <RouterLink v-for="item in operationModules" :key="item.key" :to="item.to" class="dashboard-module-card">
          <span>{{ item.label }}</span>
          <strong>{{ formatNumber(item.total) }}</strong>
          <small>待处理 {{ formatNumber(item.pending) }}</small>
        </RouterLink>
      </div>
    </section>

    <section class="dashboard-panel">
      <div class="dashboard-section-head">
        <h3>状态跟踪提示</h3>
        <RouterLink :to="sectionEntryMap.operations" class="dashboard-inline-link">进入业务作业</RouterLink>
      </div>
      <div class="dashboard-status-grid">
        <div v-for="item in statusTrackingTips" :key="item.title" class="dashboard-status-item">
          <span>{{ item.title }}</span>
          <strong>{{ item.value }}<small>条</small></strong>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="dashboard-two-column">
      <article class="dashboard-panel">
        <div class="dashboard-section-head">
          <h3>库房风险</h3>
          <RouterLink :to="sectionEntryMap.warehouse" class="dashboard-inline-link">进入库房管理</RouterLink>
        </div>
        <div class="dashboard-risk-grid">
          <div v-for="item in warehouseStats" :key="item.label" class="dashboard-risk-item">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}<small>{{ item.unit }}</small></strong>
          </div>
        </div>
      </article>

      <article class="dashboard-panel">
        <div class="dashboard-section-head">
          <h3>主数据与系统</h3>
          <RouterLink :to="sectionEntryMap['master-data']" class="dashboard-inline-link">进入主数据</RouterLink>
        </div>
        <div class="dashboard-risk-grid">
          <div v-for="item in masterAndSystemStats" :key="item.label" class="dashboard-risk-item">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}<small>{{ item.unit }}</small></strong>
          </div>
        </div>
      </article>
    </section>

    <section class="dashboard-panel">
      <div class="dashboard-section-head">
        <h3>报表中心</h3>
        <RouterLink :to="sectionEntryMap.reports" class="dashboard-inline-link">进入报表中心</RouterLink>
      </div>
      <div class="dashboard-report-grid">
        <div v-for="item in reportStats" :key="item.label" class="dashboard-report-item">
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}<small>{{ item.unit }}</small></strong>
        </div>
      </div>
      <a-alert v-if="error" class="dashboard-alert" type="error" show-icon :message="error" />
    </section>

    <section class="dashboard-panel dashboard-trend-panel">
      <div class="dashboard-trend-toolbar">
        <h3>业务与预警趋势</h3>
        <div class="dashboard-date-filter">
          <span>统计时间</span>
          <a-range-picker
            ref="trendPickerRef"
            v-model:value="trendDateRange"
            :open="trendPickerOpen"
            value-format="YYYY-MM-DD"
            :allow-clear="false"
            :placeholder="['开始日期', '结束日期']"
            @change="handleTrendDateRangeChange"
            @openChange="handleTrendPickerOpenChange"
            @update:open="handleTrendPickerOpenChange"
          />
        </div>
        <a-segmented
          v-model:value="trendRange"
          :options="trendRangeOptions"
          @change="handleTrendRangeChange"
          @click="handleTrendRangeSegmentClick"
        />
      </div>

      <div class="dashboard-chart">
        <div class="dashboard-chart__y-axis">
          <span
            v-for="(label, index) in yAxisLabels"
            :key="label"
            :style="{ top: yAxisGridTop(index), transform: yAxisLabelTransform(index) }"
          >
            {{ label }}
          </span>
        </div>
        <div class="dashboard-chart__plot">
          <div class="dashboard-chart__body">
            <div
              v-for="(label, index) in yAxisLabels"
              :key="`grid-${label}`"
              class="dashboard-chart__grid-line"
              :style="{ top: yAxisGridTop(index) }"
            ></div>
            <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
              <polyline :points="businessTrendPoints" />
              <polyline class="is-warning" :points="warningTrendPoints" />
            </svg>
          </div>
          <div class="dashboard-chart__x-axis">
            <span
              v-for="item in trendAxisLabels"
              :key="`${item.index}-${item.label}`"
              :style="item.style"
            >
              {{ item.label }}
            </span>
          </div>
        </div>
      </div>

      <div class="dashboard-chart-legend">
        <span><i class="is-business"></i>业务单据</span>
        <span><i class="is-warning"></i>库存预警</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  DatabaseOutlined,
  FileTextOutlined,
  ProfileOutlined,
  WarningOutlined,
} from "@ant-design/icons-vue";
import { formatDate, formatDateTime } from "../utils/date";
import { fetchDashboardOverview } from "../api/dashboard";
import { pageErrorMessage } from "../api/http";
import { navTree } from "../config/navigation";
import { businessRoutePermissions } from "../config/businessPermissions";
import { masterDataRoutePermissions } from "../config/masterDataPermissions";
import { reportRoutePermissions } from "../config/reportPermissions";
import { warehouseRoutePermissions } from "../config/warehousePermissions";
import { useAuth } from "../composables/useAuth";

const TREND_CHART_WIDTH = 1000;
const TREND_CHART_HEIGHT = 240;

const error = ref("");
const trendRange = ref("day");
const trendDateRange = ref([]);
const trendPickerOpen = ref(false);
const trendPickerRef = ref();
const { currentUser, hasPermission } = useAuth();

const emptyDashboard = {
  loginInfo: { userName: "system", ip: "-", lastLogin: "-" },
  summary: {
    materialCount: 0,
    pendingBusiness: 0,
    warningOpenCount: 0,
    reportTemplateCount: 0,
  },
  masterData: {
    materialCount: 0,
    supplierCount: 0,
    manufacturerCount: 0,
    categoryCount: 0,
    catalogCount: 0,
    warehouseArchiveCount: 0,
    dictionaryCount: 0,
    periodCount: 0,
  },
  operations: {
    totalBusiness: 0,
    pendingBusiness: 0,
    todayBusiness: 0,
    modules: [],
    statusTracking: {
      reviewPending: 0,
      completed: 0,
      abnormal: 0,
    },
  },
  warehouse: {
    warehouseArchiveCount: 0,
    monthlyRecordCount: 0,
    checkReportCount: 0,
    abnormalCheckCount: 0,
    warningOpenCount: 0,
    warningMonthCount: 0,
  },
  reports: {
    reportTemplateCount: 0,
    reportLogsToday: 0,
    reportLogsMonth: 0,
  },
  system: {
    userCount: 0,
    activeUserCount: 0,
    orgCount: 0,
    roleCount: 0,
    systemLogsToday: 0,
  },
  trend: {
    startDate: "-",
    endDate: "-",
    points: [],
  },
};

const dashboard = ref(structuredClone(emptyDashboard));

const sectionEntryMap = Object.fromEntries(
  navTree.map((group) => [group.key, group.children[0]?.to]).filter(([, to]) => Boolean(to))
);

const routePermissionMap = {
  "/system/users": "sys:user:view",
  "/system/organizations": ["sys:org:view", "sys:org:manage"],
  "/system/roles": ["sys:role:view", "sys:role:manage"],
  "/system/permissions": ["sys:permission:view", "sys:permission:assign"],
  "/system/logs": "sys:log:view",
  ...masterDataRoutePermissions,
  ...businessRoutePermissions,
  ...warehouseRoutePermissions,
  ...reportRoutePermissions,
};

const trendRangeOptions = [
  { label: "近五年", value: "year" },
  { label: "近十二月", value: "month" },
  { label: "近三十日", value: "day" },
  { label: "自定义", value: "custom" },
];

const operationRoutes = {
  purchase: "/operations/purchase-orders",
  requisition: "/operations/requisitions",
  stockIn: "/operations/stock-in",
  stockOut: "/operations/stock-out",
  stockCheck: "/operations/stock-check",
  returnOrder: "/operations/return-orders",
  lossOrder: "/operations/loss-orders",
  overflowOrder: "/operations/overflow-orders",
};
const operationModuleLabels = {
  purchase: "采购订单",
  requisition: "科室请领",
  stockIn: "一级库入库",
  stockOut: "一级库出库",
  stockCheck: "一级库盘点",
  returnOrder: "一级库退货",
  lossOrder: "一级库报损",
  overflowOrder: "一级库报溢",
};

const topCards = computed(() => [
  {
    title: "\u7269\u8d44\u6863\u6848",
    value: formatNumber(dashboard.value.summary.materialCount),
    unit: "\u6761",
    note: "\u4e3b\u6570\u636e\u7269\u8d44\u6863\u6848\u603b\u91cf",
    icon: DatabaseOutlined,
  },
  {
    title: "\u5f85\u5904\u7406\u4e1a\u52a1",
    value: formatNumber(dashboard.value.summary.pendingBusiness),
    unit: "\u5355",
    note: "\u91c7\u8d2d\u3001\u8bf7\u9886\u3001\u51fa\u5165\u5e93\u7b49\u672a\u5b8c\u6210\u5355\u636e",
    icon: ProfileOutlined,
  },
  {
    title: "\u5e93\u5b58\u9884\u8b66",
    value: formatNumber(dashboard.value.summary.warningOpenCount),
    unit: "\u6761",
    note: "\u672a\u5904\u7406\u5e93\u5b58\u4e0a\u4e0b\u9650\u9884\u8b66",
    icon: WarningOutlined,
  },
  {
    title: "\u62a5\u8868\u6a21\u677f",
    value: formatNumber(dashboard.value.summary.reportTemplateCount),
    unit: "\u4e2a",
    note: "\u62a5\u8868\u4e2d\u5fc3\u53ef\u7528\u6253\u5370\u6a21\u677f",
    icon: FileTextOutlined,
  },
]);

const accountName = computed(() => currentUser.value?.realName || currentUser.value?.username || "system");

const quickLinkCandidates = [
  { label: "\u91c7\u8d2d\u8ba2\u5355", to: "/operations/purchase-orders" },
  { label: "\u5e93\u5b58\u9884\u8b66", to: "/warehouse/inventory-alerts" },
  { label: "\u62a5\u8868\u4e2d\u5fc3", to: sectionEntryMap.reports },
  { label: "\u7528\u6237\u7ba1\u7406", to: "/system/users" },
];

const quickLinks = computed(() => quickLinkCandidates.filter((item) => item.to && canAccessPath(item.to)));

const operationModules = computed(() =>
  dashboard.value.operations.modules.map((item) => ({
    ...item,
    label: operationModuleLabels[item.key] || item.label,
    to: operationRoutes[item.key] || sectionEntryMap.operations,
  }))
);

const statusTrackingTips = computed(() => {
  const tracking = dashboard.value.operations.statusTracking || {};
  return [
    {
      title: "\u5f85\u5ba1\u6838\u5355\u636e",
      value: formatNumber(tracking.reviewPending),
      description: `\u5f53\u524d\u5171\u6709 ${formatNumber(tracking.reviewPending)} \u6761\u5f85\u5904\u7406\u5355\u636e\u3002`,
    },
    {
      title: "\u5df2\u5b8c\u6210\u6d41\u8f6c",
      value: formatNumber(tracking.completed),
      description: `\u5df2\u5ba1\u6838\u6216\u5df2\u5b8c\u6210\u5171 ${formatNumber(tracking.completed)} \u6761\u3002`,
    },
    {
      title: "\u5f02\u5e38\u4e0e\u9a73\u56de",
      value: formatNumber(tracking.abnormal),
      description: `\u9a73\u56de\u6216\u5e93\u5b58\u540c\u6b65\u5f02\u5e38\u5171 ${formatNumber(tracking.abnormal)} \u6761\u3002`,
    },
  ];
});

const warehouseStats = computed(() => [
  { label: "\u5e93\u623f\u6863\u6848", value: formatNumber(dashboard.value.warehouse.warehouseArchiveCount), unit: "\u4e2a" },
  { label: "\u672c\u6708\u6708\u7ed3\u8bb0\u5f55", value: formatNumber(dashboard.value.warehouse.monthlyRecordCount), unit: "\u6761" },
  { label: "\u672c\u6708\u6838\u67e5\u62a5\u544a", value: formatNumber(dashboard.value.warehouse.checkReportCount), unit: "\u4efd" },
  { label: "\u5f02\u5e38\u6838\u67e5\u62a5\u544a", value: formatNumber(dashboard.value.warehouse.abnormalCheckCount), unit: "\u4efd" },
  { label: "\u672a\u5904\u7406\u9884\u8b66", value: formatNumber(dashboard.value.warehouse.warningOpenCount), unit: "\u6761" },
  { label: "\u672c\u6708\u9884\u8b66", value: formatNumber(dashboard.value.warehouse.warningMonthCount), unit: "\u6761" },
]);

const masterAndSystemStats = computed(() => [
  { label: "\u4f9b\u5e94\u5546", value: formatNumber(dashboard.value.masterData.supplierCount), unit: "\u5bb6" },
  { label: "\u751f\u4ea7\u5382\u5546", value: formatNumber(dashboard.value.masterData.manufacturerCount), unit: "\u5bb6" },
  { label: "\u7269\u8d44\u5206\u7c7b", value: formatNumber(dashboard.value.masterData.categoryCount), unit: "\u7c7b" },
  { label: "\u4f9b\u8d27\u76ee\u5f55", value: formatNumber(dashboard.value.masterData.catalogCount), unit: "\u6761" },
  { label: "\u542f\u7528\u7528\u6237", value: formatNumber(dashboard.value.system.activeUserCount), unit: "\u4eba" },
  { label: "\u7ec4\u7ec7/\u89d2\u8272", value: `${formatNumber(dashboard.value.system.orgCount)}/${formatNumber(dashboard.value.system.roleCount)}`, unit: "\u7ec4" },
]);

const reportStats = computed(() => [
  { label: "\u6a21\u677f\u6570\u91cf", value: formatNumber(dashboard.value.reports.reportTemplateCount), unit: "\u4e2a" },
  { label: "\u4eca\u65e5\u62a5\u8868\u64cd\u4f5c", value: formatNumber(dashboard.value.reports.reportLogsToday), unit: "\u6b21" },
  { label: "\u672c\u6708\u62a5\u8868\u64cd\u4f5c", value: formatNumber(dashboard.value.reports.reportLogsMonth), unit: "\u6b21" },
  { label: "\u4eca\u65e5\u7cfb\u7edf\u64cd\u4f5c", value: formatNumber(dashboard.value.system.systemLogsToday), unit: "\u6b21" },
]);

const trendTimeBounds = computed(() => {
  const points = dashboard.value.trend.points || [];
  if (!points.length) return null;

  const values = points
    .map((item) => parseTrendDateValue(item.date))
    .filter((value) => Number.isFinite(value));
  if (!values.length) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? null : { min, max };
});

const trendAxisLabels = computed(() => {
  const points = dashboard.value.trend.points || [];
  if (!points.length) return [];
  const maxLabels = 10;
  const labelCount = Math.min(maxLabels, points.length);
  const indexes = labelCount === 1
    ? [0]
    : Array.from({ length: labelCount }, (_, index) => Math.round((index * (points.length - 1)) / (labelCount - 1)));
  return [...new Set(indexes)]
    .map((index) => ({ item: points[index], index }))
    .map(({ item, index }) => {
      const left = trendPointRatio(item, index, points.length) * 100;
      return {
        index,
        label: formatTrendAxisDate(item.date),
        style: {
          left: `${left}%`,
          transform: index === 0
            ? "translateX(0)"
            : index === points.length - 1
              ? "translateX(-100%)"
              : "translateX(-50%)",
        },
      };
    });
});

const trendMax = computed(() => {
  const points = dashboard.value.trend.points || [];
  const dataMax = Math.max(...points.flatMap((item) => [item.businessCount, item.warningCount]), 0);
  const step = niceAxisStep(dataMax);
  return Math.max(step, Math.ceil(dataMax / step) * step);
});

const yAxisLabels = computed(() => {
  const max = trendMax.value;
  const step = niceAxisStep(max);
  const labels = [];
  for (let value = max; value >= 0; value -= step) {
    labels.push(value);
  }
  return labels[labels.length - 1] === 0 ? labels : [...labels, 0];
});

const businessTrendPoints = computed(() => buildPolyline("businessCount"));
const warningTrendPoints = computed(() => buildPolyline("warningCount"));

function formatNumber(value) {
  return Number(value || 0).toLocaleString("zh-CN");
}

function canAccessPath(path) {
  const requirement = routePermissionMap[path];
  if (!requirement) return true;
  if (Array.isArray(requirement)) return requirement.some((code) => hasPermission(code));
  return hasPermission(requirement);
}

function formatTrendAxisDate(value) {
  const text = String(value || "").trim();
  if (/^\d{4}$/.test(text) || /^\d{4}-\d{2}$/.test(text)) return text;
  return formatDate(value);
}

function parseTrendDateValue(value) {
  const text = String(value || "").trim();
  if (/^\d{4}$/.test(text)) return new Date(Number(text), 0, 1).getTime();
  if (/^\d{4}-\d{2}$/.test(text)) {
    const [year, month] = text.split("-").map(Number);
    return new Date(year, month - 1, 1).getTime();
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day).getTime();
  }
  const timestamp = new Date(text).getTime();
  return Number.isNaN(timestamp) ? NaN : timestamp;
}

function niceAxisStep(max) {
  const value = Math.max(Number(max) || 0, 1);
  if (value <= 5) return 1;

  const roughStep = value / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const niceNormalized = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = niceNormalized * magnitude;
  return step < 10 ? Math.ceil(step) : step;
}

function yAxisGridTop(index) {
  const count = yAxisLabels.value.length;
  if (count <= 1) return "100%";
  return `${(index / (count - 1)) * 100}%`;
}

function yAxisLabelTransform(index) {
  if (index === 0) return "translateY(0)";
  if (index === yAxisLabels.value.length - 1) return "translateY(-100%)";
  return "translateY(-50%)";
}

function trendPointRatio(item, index, total) {
  const bounds = trendTimeBounds.value;
  const timestamp = parseTrendDateValue(item?.date);
  if (bounds && Number.isFinite(timestamp)) {
    return Math.max(0, Math.min(1, (timestamp - bounds.min) / (bounds.max - bounds.min)));
  }
  return total <= 1 ? 0 : index / (total - 1);
}

function svgNumber(value) {
  return Number(value.toFixed(2));
}

function buildPolyline(key) {
  const points = dashboard.value.trend.points || [];
  if (!points.length) return `0,${TREND_CHART_HEIGHT} ${TREND_CHART_WIDTH},${TREND_CHART_HEIGHT}`;
  return points
    .map((item, index) => {
      const x = trendPointRatio(item, index, points.length) * TREND_CHART_WIDTH;
      const ratio = Math.max(0, Math.min(1, Number(item[key] || 0) / trendMax.value));
      const y = TREND_CHART_HEIGHT - ratio * TREND_CHART_HEIGHT;
      return `${svgNumber(x)},${svgNumber(y)}`;
    })
    .join(" ");
}

async function loadDashboard(range = trendRange.value, selectedDateRange = trendDateRange.value) {
  error.value = "";
  try {
    const params = { range };
    if (range === "custom" && selectedDateRange.length === 2) {
      params.startDate = selectedDateRange[0];
      params.endDate = selectedDateRange[1];
    }
    dashboard.value = await fetchDashboardOverview(params);
    syncTrendDateRange();
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

function syncTrendDateRange() {
  const startDate = dashboard.value.trend.startDate;
  const endDate = dashboard.value.trend.endDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(startDate) && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    trendDateRange.value = [startDate, endDate];
  }
}

function handleTrendDateRangeChange(value) {
  if (!Array.isArray(value) || value.length !== 2) return;
  trendRange.value = "custom";
  trendDateRange.value = value;
  trendPickerOpen.value = false;
  loadDashboard("custom", value);
}

function handleTrendPickerOpenChange(open) {
  trendPickerOpen.value = open;
}

function handleTrendRangeChange(value) {
  if (value === "custom") {
    openTrendPicker();
    return;
  }
  trendPickerOpen.value = false;
  loadDashboard(value);
}

function handleTrendRangeSegmentClick(event) {
  if (event.target?.closest?.(".ant-segmented-item")?.textContent?.trim() !== "自定义") return;
  trendRange.value = "custom";
  openTrendPicker();
}

async function openTrendPicker() {
  trendPickerOpen.value = true;
  await nextTick();
  trendPickerRef.value?.focus?.();
}

onMounted(loadDashboard);
</script>

<style scoped>
.dashboard-page {
  display: grid;
  gap: 14px;
  min-height: 100%;
  padding: 16px;
  background: #f7fbff;
}

.dashboard-top-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(320px, 1.25fr);
  gap: 14px;
}

.dashboard-stat-card,
.dashboard-welcome-card,
.dashboard-panel {
  border: 1px solid #cfeaff;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(54, 142, 205, 0.18);
}

.dashboard-stat-card {
  position: relative;
  min-height: 150px;
  padding: 20px 22px;
  background: #eef8ff;
  overflow: hidden;
}

.dashboard-stat-card__title,
.dashboard-panel h3 {
  margin: 0;
  color: #173b68;
  font-size: 18px;
  font-weight: 700;
}

.dashboard-stat-card__value {
  margin-top: 24px;
  color: #062c5d;
  font-size: 34px;
  font-weight: 700;
  line-height: 1;
}

.dashboard-stat-card__value span,
.dashboard-business-summary small,
.dashboard-risk-item small,
.dashboard-report-item small {
  margin-left: 4px;
  color: #496f9e;
  font-size: 16px;
  font-weight: 500;
}

.dashboard-stat-card__footer {
  max-width: 180px;
  margin-top: 22px;
  color: #657d9f;
  font-weight: 700;
}

.dashboard-stat-card__icon {
  position: absolute;
  right: 18px;
  bottom: 16px;
  color: #c7e9ff;
  font-size: 46px;
}

.dashboard-welcome-card {
  display: grid;
  min-height: 200px;
  place-items: center;
}

.dashboard-welcome-card__body {
  width: min(520px, 100%);
  padding: 16px 36px;
}

.dashboard-welcome-card h2 {
  margin: 0 0 18px;
  color: #062c5d;
  font-size: 18px;
  text-align: center;
}

.dashboard-welcome-card ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  color: #173b68;
  font-weight: 700;
  list-style: none;
}

.dashboard-welcome-card li::before {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 8px;
  border-radius: 50%;
  background: #4ba3e7;
  content: "";
}

.dashboard-quick-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.dashboard-quick-actions a,
.dashboard-module-card {
  border: 1px solid #d6ecff;
  border-radius: 4px;
  color: #3f8edc;
  font-weight: 700;
  text-decoration: none;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.dashboard-quick-actions a {
  display: grid;
  min-height: 42px;
  place-items: center;
}

.dashboard-quick-actions a:hover,
.dashboard-quick-actions a:focus-visible,
.dashboard-module-card:hover,
.dashboard-module-card:focus-visible {
  border-color: #61b4f2;
  background: #f1f9ff;
}

.dashboard-panel {
  padding: 22px 24px;
}

.dashboard-section-head,
.dashboard-trend-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.dashboard-inline-link {
  color: #3f8edc;
  font-weight: 700;
}

.dashboard-business-summary,
.dashboard-report-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-top: 18px;
}

.dashboard-business-summary div,
.dashboard-risk-item,
.dashboard-report-item {
  padding: 16px;
  border: 1px solid #e1f0ff;
  border-radius: 6px;
  background: #fbfdff;
}

.dashboard-business-summary span,
.dashboard-risk-item span,
.dashboard-report-item span,
.dashboard-module-card span {
  display: block;
  color: #4e9bd9;
  font-size: 14px;
}

.dashboard-business-summary strong,
.dashboard-risk-item strong,
.dashboard-report-item strong {
  display: block;
  margin-top: 10px;
  color: #062c5d;
  font-size: 28px;
  line-height: 1;
}

.dashboard-module-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.dashboard-module-card {
  display: grid;
  gap: 8px;
  min-height: 86px;
  padding: 14px;
}

.dashboard-module-card strong {
  color: #062c5d;
  font-size: 24px;
  line-height: 1;
}

.dashboard-module-card small {
  color: #657d9f;
}

.dashboard-status-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.dashboard-status-item {
  padding: 16px;
  border: 1px solid #e1f0ff;
  border-radius: 6px;
  background: #fbfdff;
}

.dashboard-status-item span {
  display: block;
  color: #173b68;
  font-weight: 700;
}

.dashboard-status-item strong {
  display: block;
  margin-top: 10px;
  color: #062c5d;
  font-size: 28px;
  line-height: 1;
}

.dashboard-status-item small {
  margin-left: 4px;
  font-size: 14px;
  color: #657d9f;
}

.dashboard-status-item p {
  margin: 10px 0 0;
  color: #657d9f;
}

.dashboard-two-column {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.dashboard-risk-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.dashboard-report-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.dashboard-alert {
  margin-top: 12px;
}

.dashboard-date-filter {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  gap: 10px;
  padding: 0 10px 0 14px;
  background: #edf6ff;
  color: #173b68;
}

.dashboard-date-filter span {
  flex: none;
  color: #8b9db4;
}

.dashboard-date-filter :deep(.ant-picker) {
  width: 260px;
}

.dashboard-chart {
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr);
  align-items: start;
  margin-top: 20px;
}

.dashboard-chart__y-axis {
  position: relative;
  height: 240px;
  padding: 0 12px 0 0;
  color: #7b8795;
  text-align: right;
}

.dashboard-chart__y-axis span {
  position: absolute;
  right: 12px;
}

.dashboard-chart__plot {
  display: grid;
  grid-template-rows: 240px auto;
  min-width: 0;
}

.dashboard-chart__body {
  position: relative;
  min-width: 0;
  height: 240px;
}

.dashboard-chart__grid-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: #dfe8f2;
}

.dashboard-chart__grid-line:nth-child(1) {
  top: 0;
}

.dashboard-chart__grid-line:nth-child(2) {
  top: 20%;
}

.dashboard-chart__grid-line:nth-child(3) {
  top: 40%;
}

.dashboard-chart__grid-line:nth-child(4) {
  top: 60%;
}

.dashboard-chart__grid-line:nth-child(5) {
  top: 80%;
}

.dashboard-chart__grid-line:nth-child(6) {
  top: 100%;
}

.dashboard-chart svg {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
}

.dashboard-chart polyline {
  fill: none;
  stroke: #26a8f2;
  stroke-width: 3;
}

.dashboard-chart polyline.is-warning {
  stroke: #f7b51b;
}

.dashboard-chart__x-axis {
  position: relative;
  width: 100%;
  height: 34px;
  color: #7b8795;
}

.dashboard-chart__x-axis span {
  position: absolute;
  top: 0;
  max-width: 92px;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dashboard-chart-legend {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 12px;
  color: #496f9e;
}

.dashboard-chart-legend i {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 8px;
  border-radius: 50%;
}

.dashboard-chart-legend .is-business {
  background: #26a8f2;
}

.dashboard-chart-legend .is-warning {
  background: #f7b51b;
}

@media (max-width: 1400px) {
  .dashboard-top-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-welcome-card {
    grid-column: span 2;
  }

  .dashboard-module-grid,
  .dashboard-business-summary,
  .dashboard-status-grid,
  .dashboard-report-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 980px) {
  .dashboard-two-column,
  .dashboard-risk-grid,
  .dashboard-status-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-page {
    padding: 12px;
  }

  .dashboard-top-grid,
  .dashboard-module-grid,
  .dashboard-business-summary,
  .dashboard-status-grid,
  .dashboard-report-grid {
    grid-template-columns: 1fr;
  }

  .dashboard-welcome-card {
    grid-column: auto;
  }

  .dashboard-panel,
  .dashboard-stat-card {
    padding: 18px;
  }

  .dashboard-quick-actions {
    grid-template-columns: 1fr;
  }

  .dashboard-chart {
    grid-template-columns: 42px minmax(0, 1fr);
  }

  .dashboard-chart__x-axis span {
    max-width: 72px;
    font-size: 12px;
  }
}
</style>
