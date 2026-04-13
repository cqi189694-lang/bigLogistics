<template>
  <div class="page-shell">
    <OperationsHeader
      v-if="showWorkbench"
      :stat-cards="statCards"
      :show-create="showWorkbench"
      :create-label="currentCreateLabel"
      @refresh="reloadCurrentView"
      @create="openCreate"
    />

    <template v-if="showWarehouse">
      <div class="metric-cards">
        <a-card v-for="item in warehouseStatCards" :key="item.label" class="metric-card" :bordered="false">
          <div class="metric-label">{{ item.label }}</div>
          <div class="metric-value">{{ item.value }}</div>
          <div class="page-description">{{ item.note }}</div>
        </a-card>
      </div>

      <a-card :bordered="false" class="page-card">
        <div class="page-toolbar">
          <div>
            <h2 class="page-title">{{ route.meta.title || "库房管理" }}</h2>
            <p class="page-description">{{ route.meta.subtitle || "围绕库房状态、月结、核查和预警进行管理。" }}</p>
          </div>
          <a-space wrap>
            <a-button @click="reloadCurrentView">刷新全部</a-button>
          </a-space>
        </div>
      </a-card>
    </template>

    <a-alert
      v-if="error"
      type="error"
      show-icon
      :message="error"
      closable
      @close="error = ''"
    />

    <OperationsWorkbench
      v-if="showWorkbench"
      :tabs="tabs"
      :current-module="currentModule"
      :filters="filters"
      :action-actor="actionActor"
      :status-options="statusOptions"
      :mode-options="currentModeOptions"
      :order-columns="orderColumns"
      :paged-orders="pagedOrders"
      :order-pagination="orderPagination"
      :loading-orders="loading.orders"
      :timeline-info="timelineInfo"
      :workflow-columns="workflowColumns"
      :workflow="workflow"
      :workflow-mode-options="workflowModeOptions"
      :materials="overview.materials"
      :logs="logs"
      :loading-logs="loading.logs"
      :route-summary="routeSummary"
      :selected-order-label="selectedOrderLabel"
      :selected-order-route-results="selectedOrderRouteResults"
      :mode-label="modeLabel"
      :display-dept="displayDept"
      :status-color="statusColor"
      :status-label="statusLabel"
      :status-tips="statusTips"
      @switch-module="handleWorkbenchModuleChange"
      @query="loadOrders"
      @reset="resetFilters"
      @export="downloadExport"
      @refresh-logs="loadLogs"
      @table-change="handleOrderTableChange"
      @edit="openEdit"
      @submit-order="submitOrder"
      @approve-order="approveOrder"
      @reject-order="rejectOrder"
      @timeline="showTimeline"
      @remove-order="removeOrder"
      @update-approvers="updateApprovers"
      @add-workflow-node="addWorkflowNode"
      @save-workflow="saveWorkflow"
      @update:actionActor="setActionActor"
      @inspect-order="inspectOrder"
    />

    <WarehouseManagementSection
      v-if="showWarehouse"
      :current-view="currentWarehouseView"
      :monthly-form="monthlyForm"
      :warning-form="warningForm"
      :warehouse-options="warehouseOptions"
      :material-options="materialOptions"
      :monthly-action-options="monthlyActionOptions"
      :warning-config-columns="warningConfigColumns"
      :paged-warning-configs="pagedWarningConfigs"
      :warning-config-pagination="warningConfigPagination"
      :loading="loading.warehouse"
      :monthly-records="monthlyRecords"
      :warning-records="warningRecords"
      :check-reports="checkReports"
      :mode-label="modeLabel"
      @submit-monthly="submitMonthlyAction"
      @run-check="runCheck"
      @run-warnings="runWarnings"
      @submit-warning-config="submitWarningConfig"
      @warning-table-change="handleWarningConfigTableChange"
      @remove-warning-config="removeWarningConfig"
      @mark-warning-handled="markWarningHandled"
    />

    <OrderEditorModal
      :state="modal"
      :current-label="currentLabel"
      :current-mode-options="currentModeOptions"
      :primary-field-label="primaryFieldLabel"
      :primary-field-key="primaryFieldKey"
      :secondary-field-label="secondaryFieldLabel"
      :secondary-field-key="secondaryFieldKey"
      :date-field-label="dateFieldLabel"
      :date-field-key="dateFieldKey"
      :contact-field-label="contactFieldLabel"
      :contact-field-key="contactFieldKey"
      :related-field-label="relatedFieldLabel"
      :related-field-key="relatedFieldKey"
      :reason-field-label="reasonFieldLabel"
      :reason-field-key="reasonFieldKey"
      :uses-supplier="usesSupplier"
      :uses-warehouse="usesWarehouse"
      :warehouse-options="warehouseOptions"
      :supplier-options="supplierOptions"
      :material-options="materialOptions"
      :line-columns="lineColumns"
      :line-rows="lineRows"
      :line-quantity-key="lineQuantityKey"
      :line-price-key="linePriceKey"
      :line-amount-key="lineAmountKey"
      :line-material-text="lineMaterialText"
      @submit="submitModal"
      @close="modal.visible = false"
      @sync-supplier-contact="syncSupplierContact"
      @sync-line-material="syncLineMaterial"
      @remove-line="removeLine"
      @add-line="addLine"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import OperationsHeader from "../components/operations/OperationsHeader.vue";
import OperationsWorkbench from "../components/operations/OperationsWorkbench.vue";
import OrderEditorModal from "../components/operations/OrderEditorModal.vue";
import WarehouseManagementSection from "../components/operations/WarehouseManagementSection.vue";
import {
  approveBusinessOrder,
  createBusinessOrder,
  deleteBusinessOrder,
  deleteWarningConfig,
  exportBusinessOrders,
  fetchBusinessLogs,
  fetchBusinessOrderDetail,
  fetchBusinessOrders,
  fetchBusinessOverview,
  fetchBusinessTimeline,
  fetchBusinessWorkflow,
  fetchCheckReports,
  fetchMonthlyRecords,
  fetchWarningConfigs,
  fetchWarningRecords,
  handleWarningRecord,
  rejectBusinessOrder,
  runMonthlyAction,
  runOneClickCheck,
  runWarningScan,
  saveBusinessWorkflow,
  saveWarningConfig,
  submitBusinessOrder,
  updateBusinessOrder,
} from "../api/business";

const route = useRoute();
const router = useRouter();

const routeModuleMap = {
  "/operations/purchase-orders": "purchase",
  "/operations/requisitions": "requisition",
  "/operations/stock-in": "stockIn",
  "/operations/stock-out": "stockOut",
  "/operations/stock-check": "stockCheck",
  "/operations/return-orders": "returnOrder",
  "/operations/loss-orders": "lossOrder",
  "/operations/overflow-orders": "overflowOrder",
};

const moduleRouteMap = {
  purchase: "/operations/purchase-orders",
  requisition: "/operations/requisitions",
  stockIn: "/operations/stock-in",
  stockOut: "/operations/stock-out",
  stockCheck: "/operations/stock-check",
  returnOrder: "/operations/return-orders",
  lossOrder: "/operations/loss-orders",
  overflowOrder: "/operations/overflow-orders",
};

const warehousePaths = [
  "/warehouse/overview",
  "/warehouse/monthly-closing",
  "/warehouse/audit",
  "/warehouse/inventory-alerts",
];
const warehouseViewMap = {
  "/warehouse/overview": "overview",
  "/warehouse/monthly-closing": "monthly",
  "/warehouse/audit": "audit",
  "/warehouse/inventory-alerts": "alerts",
};

const tabs = [
  { key: "purchase", label: "采购单" },
  { key: "requisition", label: "请领单" },
  { key: "stockIn", label: "一级库入库单" },
  { key: "stockOut", label: "一级库出库单" },
  { key: "stockCheck", label: "盘点单" },
  { key: "returnOrder", label: "退货单" },
  { key: "lossOrder", label: "报损单" },
  { key: "overflowOrder", label: "报溢单" },
];

const statusOptions = [
  { label: "草稿", value: "draft" },
  { label: "未审核", value: "approving" },
  { label: "已审核", value: "approved" },
  { label: "驳回", value: "rejected" },
  { label: "已完成", value: "completed" },
  { label: "已取消", value: "cancelled" },
  { label: "库存同步异常", value: "inventorySyncError" },
];

const workflowModeOptions = [
  { label: "串行审批", value: "serial" },
  { label: "并行审批", value: "parallel" },
];

const monthlyActionOptions = [
  { label: "预月结", value: "preClose" },
  { label: "正式月结", value: "close" },
  { label: "反月结", value: "reverse" },
  { label: "暂封", value: "seal" },
  { label: "解除暂封", value: "unseal" },
];

const orderColumns = [
  { title: "单号", dataIndex: "orderNo", key: "orderNo" },
  { title: "来源方式", key: "mode", width: 120 },
  { title: "部门 / 库房", key: "dept" },
  { title: "数量", key: "totalQuantity", width: 100 },
  { title: "金额", key: "totalAmount", width: 120 },
  { title: "状态", key: "status", width: 120 },
  { title: "操作", key: "actions", width: 320 },
];

const workflowColumns = [
  { title: "节点", key: "node", width: 80 },
  { title: "名称", key: "name" },
  { title: "审批人", key: "approvers" },
  { title: "模式", key: "mode", width: 120 },
];

const warningConfigColumns = [
  { title: "物资", dataIndex: "materialCode", key: "materialCode" },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode" },
  { title: "下限", key: "minQty", width: 100 },
  { title: "上限", key: "maxQty", width: 100 },
  { title: "操作", key: "actions", width: 90 },
];

const lineColumns = [
  { title: "物资", key: "materialCode", width: 220 },
  { title: "规格", key: "specification", width: 140 },
  { title: "单位", key: "unit", width: 90 },
  { title: "数量", key: "quantity", width: 120 },
  { title: "单价", key: "price", width: 120 },
  { title: "金额", key: "amount", width: 120 },
  { title: "备注", key: "remark" },
  { title: "操作", key: "actions", width: 80 },
];

const currentModule = ref("purchase");
const filters = reactive({
  keyword: "",
  status: undefined,
  mode: undefined,
  startDate: "",
  endDate: "",
});
const actionActor = ref("manager_1");
const timelineInfo = ref("");
const error = ref("");

const loading = reactive({ orders: false, logs: false, warehouse: false });

const overview = reactive({
  materials: [],
  suppliers: [],
  warehouses: [],
  stats: {
    purchaseCount: 0,
    requisitionCount: 0,
    stockInCount: 0,
    stockOutCount: 0,
    stockCheckCount: 0,
    returnCount: 0,
    lossCount: 0,
    overflowCount: 0,
    warningCount: 0,
  },
});

const orders = ref([]);
const logs = ref([]);
const workflow = ref([]);
const warningConfigs = ref([]);
const warningRecords = ref([]);
const monthlyRecords = ref([]);
const checkReports = ref([]);
const selectedOrderDetail = ref(null);

const orderPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const warningConfigPagination = reactive({ current: 1, pageSize: 5, total: 0, showSizeChanger: true });

const modal = reactive({ visible: false, mode: "create", editId: null, form: {} });

const monthlyForm = reactive({
  warehouseCode: "WH-001",
  action: "preClose",
  month: new Date().toISOString().slice(0, 7),
  remark: "",
});

const warningForm = reactive({
  warehouseCode: "WH-001",
  materialCode: undefined,
  minQty: 10,
  maxQty: 100,
});

const supplierLookup = computed(() =>
  Object.fromEntries((overview.suppliers || []).map((item) => [item.code, item]))
);
const materialLookup = computed(() =>
  Object.fromEntries((overview.materials || []).map((item) => [item.code, item]))
);
const currentLabel = computed(() => tabs.find((item) => item.key === currentModule.value)?.label || "");
const showWarehouse = computed(() => warehousePaths.includes(route.path));
const showWorkbench = computed(() => !showWarehouse.value);

const statCards = computed(() => [
  { label: "采购单", value: overview.stats.purchaseCount, note: "采购模块单据量" },
  { label: "请领单", value: overview.stats.requisitionCount, note: "科室申请流转量" },
  { label: "入库 / 出库", value: `${overview.stats.stockInCount} / ${overview.stats.stockOutCount}`, note: "库存流转概览" },
  { label: "盘点 / 预警", value: `${overview.stats.stockCheckCount} / ${overview.stats.warningCount}`, note: "盘点与预警任务" },
]);

const currentCreateLabel = computed(() => `${currentLabel.value || "业务"}新增`);
const currentWarehouseView = computed(() => warehouseViewMap[route.path] || "overview");
const warehouseStatCards = computed(() => [
  { label: "库房数量", value: warehouseOptions.value.length, note: "当前参与库房管理的库房档案" },
  { label: "月结记录", value: monthlyRecords.value.length, note: "用于跟踪月结与反月结执行情况" },
  { label: "核查报告", value: checkReports.value.length, note: "一键核查的执行结果与异常摘要" },
  {
    label: "待处理预警",
    value: warningRecords.value.filter((item) => item.status !== "handled").length,
    note: "库存不足、超额等尚未处理的提醒",
  },
]);

const warehouseOptions = computed(() =>
  (overview.warehouses || []).map((item) => ({ label: `${item.code} / ${item.name}`, value: item.code }))
);
const supplierOptions = computed(() =>
  (overview.suppliers || []).map((item) => ({ label: item.name, value: item.code }))
);
const materialOptions = computed(() =>
  (overview.materials || []).map((item) => ({ label: `${item.name} / ${item.code}`, value: item.code }))
);

const pagedOrders = computed(() => {
  orderPagination.total = filteredOrders.value.length;
  const start = (orderPagination.current - 1) * orderPagination.pageSize;
  return filteredOrders.value.slice(start, start + orderPagination.pageSize);
});

const pagedWarningConfigs = computed(() => {
  warningConfigPagination.total = warningConfigs.value.length;
  const start = (warningConfigPagination.current - 1) * warningConfigPagination.pageSize;
  return warningConfigs.value.slice(start, start + warningConfigPagination.pageSize);
});

const lineRows = computed(() => (modal.form.lines || []).map((item, index) => ({ __index: index, ...item })));
const filteredOrders = computed(() =>
  orders.value.filter((item) => {
    if (filters.mode && item.mode !== filters.mode) return false;
    const dateValue = orderDateValue(item);
    if (filters.startDate && dateValue && dateValue < filters.startDate) return false;
    if (filters.endDate && dateValue && dateValue > filters.endDate) return false;
    return true;
  })
);

const fieldMap = {
  purchase: { primary: ["采购部门", "purchaseDept"], secondary: ["采购人员", "purchaseUser"], date: ["到货截止日期", "arrivalDeadline"], supplier: true, contact: ["联系方式", "contactInfo"], related: ["关联请领单号", "relatedRequisitionNo"] },
  requisition: { primary: ["申请部门", "requestDept"], secondary: ["申请人", "requestUser"], date: ["申请日期", "requestTime"], related: ["关联历史单号", "relatedHistoryNo"] },
  stockIn: { primary: ["采购部门", "purchaseDept"], secondary: ["库管员", "storekeeper"], date: ["入库日期", "inboundTime"], supplier: true, contact: ["收货人", "receiver"], related: ["关联采购单号", "relatedPurchaseNo"] },
  stockOut: { primary: ["领用部门", "useDept"], secondary: ["领用人", "useUser"], date: ["出库日期", "outboundTime"], related: ["关联请领单号", "relatedRequisitionNo"] },
  stockCheck: { primary: ["盘点人", "checker"], secondary: ["盘点编号", "checkNo"], date: ["盘点日期", "checkDate"], warehouse: true },
  returnOrder: { primary: ["采购部门", "purchaseDept"], secondary: ["退货人", "returnPerson"], date: ["退货日期", "returnDate"], supplier: true, warehouse: true, related: ["关联入库单号", "relatedStockInNo"] },
  lossOrder: { primary: ["报损人", "lossPerson"], secondary: ["报损编号", "lossNo"], date: ["报损日期", "lossDate"], reason: ["报损原因", "reason"], warehouse: true },
  overflowOrder: { primary: ["报溢人", "overflowPerson"], secondary: ["报溢编号", "overflowNo"], date: ["报溢日期", "overflowDate"], reason: ["报溢原因", "reason"], warehouse: true },
};

const currentConfig = computed(() => fieldMap[currentModule.value] || {});
const currentModeOptions = computed(
  () =>
    ({
      purchase: [
        { label: "手工录入", value: "manual" },
        { label: "参照请领", value: "fromRequisition" },
      ],
      requisition: [
        { label: "手工录入", value: "manual" },
        { label: "克隆创建", value: "clone" },
        { label: "参照历史", value: "fromHistory" },
      ],
      stockIn: [
        { label: "手工录入", value: "manual" },
        { label: "参照采购", value: "fromPurchase" },
      ],
      stockOut: [
        { label: "手工录入", value: "manual" },
        { label: "参照请领", value: "fromRequisition" },
        { label: "参照入库", value: "fromStockIn" },
      ],
      returnOrder: [
        { label: "手工录入", value: "manual" },
        { label: "参照入库", value: "fromStockIn" },
      ],
    }[currentModule.value] || [{ label: "手工录入", value: "manual" }])
);

const primaryFieldLabel = computed(() => currentConfig.value.primary?.[0] || "主字段");
const primaryFieldKey = computed(() => currentConfig.value.primary?.[1] || "primaryField");
const secondaryFieldLabel = computed(() => currentConfig.value.secondary?.[0] || "次字段");
const secondaryFieldKey = computed(() => currentConfig.value.secondary?.[1] || "secondaryField");
const dateFieldLabel = computed(() => currentConfig.value.date?.[0] || "日期");
const dateFieldKey = computed(() => currentConfig.value.date?.[1] || "dateField");
const contactFieldLabel = computed(() => currentConfig.value.contact?.[0] || "");
const contactFieldKey = computed(() => currentConfig.value.contact?.[1] || "");
const relatedFieldLabel = computed(() => currentConfig.value.related?.[0] || "");
const relatedFieldKey = computed(() => currentConfig.value.related?.[1] || "");
const reasonFieldLabel = computed(() => currentConfig.value.reason?.[0] || "");
const reasonFieldKey = computed(() => currentConfig.value.reason?.[1] || "");
const usesSupplier = computed(() => !!currentConfig.value.supplier);
const usesWarehouse = computed(() => !!currentConfig.value.warehouse);
const lineQuantityKey = computed(() => (currentModule.value === "stockCheck" ? "actualQuantity" : "quantity"));
const linePriceKey = computed(() => (currentModule.value === "stockCheck" ? "actualPrice" : "unitPrice"));
const lineAmountKey = computed(() => (currentModule.value === "stockCheck" ? "actualAmount" : "amount"));
const statusTips = computed(() => {
  const counts = filteredOrders.value.reduce(
    (result, item) => {
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    },
    {}
  );
  return [
    { title: "待审核单据", description: `当前共有 ${(counts.approving || 0) + (counts.pending || 0)} 条待处理单据。` },
    { title: "已完成流转", description: `已审核/已完成共 ${(counts.approved || 0) + (counts.completed || 0)} 条。` },
    { title: "异常与驳回", description: `驳回或库存同步异常共 ${(counts.rejected || 0) + (counts.inventorySyncError || 0)} 条。` },
  ];
});
const routeSummary = computed(() => {
  const result = { total: 0, stockOut: 0, purchase: 0 };
  if (currentModule.value !== "requisition") return result;
  for (const item of orders.value) {
    const routeResult = Array.isArray(item.routeResult) ? item.routeResult : [];
    if (!routeResult.length) continue;
    result.total += 1;
    result.stockOut += routeResult.filter((entry) => entry.type === "stockOut").length;
    result.purchase += routeResult.filter((entry) => entry.type === "purchase").length;
  }
  return result;
});
const selectedOrderRouteResults = computed(() => selectedOrderDetail.value?.routeResult || []);
const selectedOrderLabel = computed(() => selectedOrderDetail.value?.orderNo || "");

function syncRouteState() {
  const moduleKey = routeModuleMap[route.path];
  if (moduleKey) {
    currentModule.value = moduleKey;
  }
}

function statusColor(status) {
  return {
    draft: "default",
    pending: "blue",
    approving: "blue",
    approved: "green",
    completed: "green",
    rejected: "red",
    cancelled: "red",
    inventorySyncError: "orange",
  }[status] || "default";
}

function statusLabel(status) {
  return {
    draft: "草稿",
    pending: "未审核",
    approving: "未审核",
    approved: "已审核",
    completed: "已完成",
    rejected: "驳回",
    cancelled: "已取消",
    inventorySyncError: "库存同步异常",
    purchaseCreated: "已生成采购单",
    handled: "已处理",
  }[status] || status || "-";
}

function modeLabel(mode) {
  return {
    manual: "手工录入",
    clone: "克隆创建",
    fromHistory: "参照历史",
    fromPurchase: "参照采购",
    fromRequisition: "参照请领",
    fromStockIn: "参照入库",
    serial: "串行审批",
    parallel: "并行审批",
    preClose: "预月结",
    close: "正式月结",
    reverse: "反月结",
    seal: "暂封",
    unseal: "解除暂封",
  }[mode] || mode || "-";
}

function displayDept(order) {
  return order.purchaseDept || order.requestDept || order.useDept || order.warehouseCode || "-";
}

function orderDateValue(order) {
  const keys = [
    "arrivalDeadline",
    "requestTime",
    "inboundTime",
    "outboundTime",
    "checkDate",
    "returnDate",
    "lossDate",
    "overflowDate",
    "createTime",
  ];
  const matched = keys.find((key) => order[key]);
  return matched ? String(order[matched]).slice(0, 10) : "";
}

function workflowViewModel(nodes) {
  return (nodes || []).map((node, index) => ({
    ...node,
    node: node.node || index + 1,
    approversText: Array.isArray(node.approvers) ? node.approvers.join(", ") : "",
  }));
}

function formatDebugPayload(data) {
  if (!data) return "";
  const text = JSON.stringify(data, null, 2);
  return text.length > 12000 ? `${text.slice(0, 12000)}\n...已截断` : text;
}

function createEmptyLine(moduleKey = currentModule.value) {
  const base = { materialCode: undefined, quantity: 1, unitPrice: 1, amount: 1, remark: "" };
  if (moduleKey === "stockCheck") {
    return { ...base, bookQuantity: 0, bookPrice: 1, actualQuantity: 0, actualPrice: 1, actualAmount: 0, diffQuantity: 0 };
  }
  return base;
}

function defaultForm() {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const common = { mode: "manual", remark: "", lines: [createEmptyLine()] };
  if (currentModule.value === "purchase") return { ...common, purchaseDept: "", purchaseUser: "", supplierCode: undefined, contactInfo: "", arrivalDeadline: tomorrow, relatedRequisitionNo: "" };
  if (currentModule.value === "requisition") return { ...common, requestDept: "", requestUser: "", requestTime: today, relatedHistoryNo: "" };
  if (currentModule.value === "stockIn") return { ...common, purchaseDept: "", storekeeper: "", supplierCode: undefined, receiver: "", inboundTime: today, relatedPurchaseNo: "" };
  if (currentModule.value === "stockOut") return { ...common, useDept: "", useUser: "", outboundTime: today, relatedRequisitionNo: "" };
  if (currentModule.value === "stockCheck") return { warehouseCode: "WH-001", checker: "", checkNo: "", checkDate: today, remark: "", lines: [createEmptyLine("stockCheck")] };
  if (currentModule.value === "returnOrder") return { ...common, purchaseDept: "", returnPerson: "", warehouseCode: "WH-001", supplierCode: undefined, returnDate: today, relatedStockInNo: "" };
  if (currentModule.value === "lossOrder") return { ...common, warehouseCode: "WH-001", lossPerson: "", lossNo: "", lossDate: today, reason: "" };
  return { ...common, warehouseCode: "WH-001", overflowPerson: "", overflowNo: "", overflowDate: today, reason: "" };
}

function resetFilters() {
  filters.keyword = "";
  filters.status = undefined;
  filters.mode = undefined;
  filters.startDate = "";
  filters.endDate = "";
  loadOrders();
}

function setActionActor(value) {
  actionActor.value = value;
}

function handleOrderTableChange(pagination) {
  orderPagination.current = pagination.current;
  orderPagination.pageSize = pagination.pageSize;
}

function handleWarningConfigTableChange(pagination) {
  warningConfigPagination.current = pagination.current;
  warningConfigPagination.pageSize = pagination.pageSize;
}

function handleWorkbenchModuleChange(moduleKey) {
  selectedOrderDetail.value = null;
  const targetPath = moduleRouteMap[moduleKey];
  if (targetPath && route.path !== targetPath) {
    router.push(targetPath);
    return;
  }
  currentModule.value = moduleKey;
}

async function loadOverview() {
  const data = await fetchBusinessOverview();
  overview.materials = data.materials || [];
  overview.suppliers = data.suppliers || [];
  overview.warehouses = data.warehouses || [];
  overview.stats = data.stats || overview.stats;
}

async function loadOrders() {
  if (!showWorkbench.value) return;
  loading.orders = true;
  try {
    orders.value = await fetchBusinessOrders(currentModule.value, filters);
    orderPagination.current = 1;
    if (currentModule.value === "requisition" && orders.value.length) {
      const currentId = selectedOrderDetail.value?.id;
      const matched = orders.value.find((item) => item.id === currentId) || orders.value[0];
      await inspectOrder(matched.id, false);
    } else {
      selectedOrderDetail.value = null;
    }
  } finally {
    loading.orders = false;
  }
}

async function loadLogs() {
  loading.logs = true;
  try {
    logs.value = await fetchBusinessLogs();
  } finally {
    loading.logs = false;
  }
}

async function loadWarehouseData() {
  loading.warehouse = true;
  try {
    const [configs, records, monthly, reports] = await Promise.all([
      fetchWarningConfigs(),
      fetchWarningRecords(),
      fetchMonthlyRecords(),
      fetchCheckReports(),
    ]);
    warningConfigs.value = configs;
    warningRecords.value = records;
    monthlyRecords.value = monthly;
    checkReports.value = reports;
  } finally {
    loading.warehouse = false;
  }
}

async function loadWorkflow() {
  if (!showWorkbench.value) return;
  const data = await fetchBusinessWorkflow(currentModule.value);
  workflow.value = workflowViewModel(data);
}

async function reloadCurrentView() {
  error.value = "";
  syncRouteState();
  try {
    if (showWorkbench.value) {
      await Promise.all([loadOverview(), loadOrders(), loadLogs(), loadWorkflow()]);
      return;
    }
    await Promise.all([loadOverview(), loadLogs(), loadWarehouseData()]);
  } catch (err) {
    error.value = err.message;
  }
}

function openCreate() {
  if (!showWorkbench.value) return;
  modal.visible = true;
  modal.mode = "create";
  modal.editId = null;
  modal.form = defaultForm();
}

async function openEdit(order) {
  error.value = "";
  try {
    const detail = await fetchBusinessOrderDetail(currentModule.value, order.id);
    modal.visible = true;
    modal.mode = "edit";
    modal.editId = order.id;
    modal.form = JSON.parse(JSON.stringify(detail));
    if (!modal.form.lines?.length) modal.form.lines = [createEmptyLine()];
  } catch (err) {
    error.value = err.message;
  }
}

async function inspectOrder(id, syncTimeline = true) {
  error.value = "";
  try {
    const detail = await fetchBusinessOrderDetail(currentModule.value, id);
    selectedOrderDetail.value = detail;
    if (syncTimeline) {
      timelineInfo.value = formatDebugPayload({
        orderNo: detail.orderNo,
        status: detail.status,
        routeResult: detail.routeResult || [],
        timeline: detail.timeline || [],
      });
    }
  } catch (err) {
    error.value = err.message;
  }
}

function addLine() {
  modal.form.lines.push(createEmptyLine(currentModule.value));
}

function removeLine(index) {
  modal.form.lines.splice(index, 1);
}

function addWorkflowNode() {
  workflow.value.push({ node: workflow.value.length + 1, name: `节点 ${workflow.value.length + 1}`, approversText: "", mode: "serial" });
}

function updateApprovers(index, value) {
  workflow.value[index].approversText = value;
}

function syncSupplierContact() {
  if (!modal.form.supplierCode || !contactFieldKey.value) return;
  const supplier = supplierLookup.value[modal.form.supplierCode];
  if (supplier && !modal.form[contactFieldKey.value]) modal.form[contactFieldKey.value] = supplier.contactInfo || "";
}

function lineMaterialText(line, field) {
  const material = materialLookup.value[line.materialCode];
  return material?.[field] || "";
}

function syncLineMaterial(index) {
  const line = modal.form.lines[index];
  const material = materialLookup.value[line.materialCode];
  if (!material) return;
  if (currentModule.value === "stockCheck") {
    line.bookQuantity = material.stockQty || 0;
    line.bookPrice = material.price || 1;
    if (!line.actualQuantity) line.actualQuantity = line.bookQuantity;
    if (!line.actualPrice) line.actualPrice = line.bookPrice;
    line.actualAmount = Number((Number(line.actualQuantity || 0) * Number(line.actualPrice || 0)).toFixed(2));
    line.diffQuantity = Number((Number(line.actualQuantity || 0) - Number(line.bookQuantity || 0)).toFixed(2));
    return;
  }
  if (!line.unitPrice || line.unitPrice <= 0) line.unitPrice = material.price || 1;
  if (!line.amount || line.amount <= 0) line.amount = Number((Number(line.quantity || 0) * Number(line.unitPrice || 0)).toFixed(2));
}

function normalizedWorkflowPayload() {
  return workflow.value.map((node, index) => ({
    node: Number(node.node || index + 1),
    name: String(node.name || "").trim() || `节点 ${index + 1}`,
    approvers: String(node.approversText || "").split(",").map((item) => item.trim()).filter(Boolean),
    mode: node.mode || "serial",
  }));
}

async function submitModal() {
  error.value = "";
  try {
    const payload = {
      ...modal.form,
      actor: actionActor.value || "system",
      lines: (modal.form.lines || []).map((line) => ({
        ...line,
        amount: Number((Number(line.amount || 0) || Number(line.quantity || 0) * Number(line.unitPrice || 0)).toFixed(2)),
        actualAmount: currentModule.value === "stockCheck"
          ? Number((Number(line.actualAmount || 0) || Number(line.actualQuantity || 0) * Number(line.actualPrice || 0)).toFixed(2))
          : line.actualAmount,
        diffQuantity: currentModule.value === "stockCheck"
          ? Number((Number(line.actualQuantity || 0) - Number(line.bookQuantity || 0)).toFixed(2))
          : line.diffQuantity,
      })),
    };
    if (modal.mode === "create") {
      await createBusinessOrder(currentModule.value, payload);
      message.success("单据创建成功");
    } else {
      await updateBusinessOrder(currentModule.value, modal.editId, payload);
      message.success("单据更新成功");
    }
    modal.visible = false;
    await reloadCurrentView();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitOrder(id) {
  try {
    await submitBusinessOrder(currentModule.value, id, actionActor.value || "system");
    message.success("单据已提交");
    await reloadCurrentView();
  } catch (err) {
    error.value = err.message;
  }
}

async function approveOrder(id) {
  try {
    await approveBusinessOrder(currentModule.value, id, "", actionActor.value || "manager_1");
    message.success("单据审核通过");
    await reloadCurrentView();
    await showTimeline(id);
  } catch (err) {
    error.value = err.message;
  }
}

async function rejectOrder(id) {
  try {
    await rejectBusinessOrder(currentModule.value, id, "页面驳回", actionActor.value || "manager_1");
    message.success("单据已驳回");
    await reloadCurrentView();
    await showTimeline(id);
  } catch (err) {
    error.value = err.message;
  }
}

function removeOrder(id) {
  Modal.confirm({
    title: "确认删除该单据？",
    async onOk() {
      try {
        await deleteBusinessOrder(currentModule.value, id);
        message.success("单据已删除");
        await reloadCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function showTimeline(id) {
  try {
    await inspectOrder(id, false);
    const data = await fetchBusinessTimeline(currentModule.value, id);
    timelineInfo.value = formatDebugPayload(data);
  } catch (err) {
    error.value = err.message;
  }
}

async function downloadExport() {
  try {
    const data = await exportBusinessOrders(currentModule.value, { format: "excel" });
    timelineInfo.value = formatDebugPayload(data);
    message.success("导出请求已完成");
  } catch (err) {
    error.value = err.message;
  }
}

async function saveWorkflow() {
  try {
    await saveBusinessWorkflow(currentModule.value, normalizedWorkflowPayload());
    message.success("审批流程已保存");
    await loadWorkflow();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitWarningConfig() {
  try {
    await saveWarningConfig(warningForm);
    message.success("预警配置已保存");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

function removeWarningConfig(id) {
  Modal.confirm({
    title: "确认删除该预警配置？",
    async onOk() {
      try {
        await deleteWarningConfig(id);
        message.success("预警配置已删除");
        await loadWarehouseData();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function runWarnings() {
  try {
    await runWarningScan();
    message.success("预警扫描完成");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function markWarningHandled(id) {
  try {
    await handleWarningRecord(id, { actor: actionActor.value || "system", remark: "页面操作标记为已处理" });
    message.success("预警已处理");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function runCheck() {
  try {
    await runOneClickCheck({ warehouseCode: monthlyForm.warehouseCode, month: monthlyForm.month, scope: "warehouse" });
    message.success("核查完成");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitMonthlyAction() {
  try {
    await runMonthlyAction({ ...monthlyForm, actor: actionActor.value || "system" });
    message.success("月结操作已执行");
    await loadOverview();
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(reloadCurrentView);

watch(
  () => route.path,
  () => {
    syncRouteState();
    reloadCurrentView();
  }
);
</script>
