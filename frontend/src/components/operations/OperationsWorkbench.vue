<template>
  <div class="operations-workbench">
    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16" align="bottom">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="关键字">
              <a-input
                v-model:value="filters.keyword"
                placeholder="单号 / 部门 / 人员 / 物资"
                allow-clear
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12" :xl="5">
            <a-form-item label="状态">
              <a-select
                v-model:value="filters.status"
                allow-clear
                :options="statusOptions"
                placeholder="全部状态"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="16" :xl="7">
            <a-form-item label="日期范围">
              <a-range-picker
                v-model:value="dateRangeValue"
                value-format="YYYY-MM-DD"
                style="width: 100%"
                :placeholder="['开始日期', '结束日期']"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="8" :xl="4" class="workbench-filter__action-col">
            <div class="workbench-filter__action-group">
              <a-button type="primary" @click="$emit('query')">查询</a-button>
              <a-button @click="$emit('reset')">重置</a-button>
              <a-button v-if="hasAdvancedFilters" type="link" class="workbench-filter__toggle" @click="toggleAdvanced">
                {{ showAdvanced ? "收起" : "高级搜索" }}
                <UpOutlined v-if="showAdvanced" />
                <DownOutlined v-else />
              </a-button>
            </div>
          </a-col>
        </a-row>

        <div v-if="showAdvanced && hasAdvancedFilters" class="workbench-filter__advanced">
          <a-row :gutter="16">
            <a-col
              v-for="field in advancedQueryFields"
              :key="field.key"
              :xs="24"
              :md="12"
              :xl="6"
            >
              <a-form-item :label="field.label">
                <a-select
                  v-if="field.type === 'select'"
                  v-model:value="filters[field.key]"
                  :options="field.options || []"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  :allow-clear="field.allowClear !== false"
                  :show-search="field.showSearch"
                />
                <a-input
                  v-else
                  v-model:value="filters[field.key]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  allow-clear
                />
              </a-form-item>
            </a-col>
          </a-row>
        </div>
      </a-form>
    </a-card>

    <a-card :bordered="false" class="page-card">
      <div class="workbench-toolbar">
        <div class="workbench-toolbar__left">
          <a-space wrap>
            <a-button v-if="canCreate" type="primary" @click="$emit('create')">
              {{ createLabel }}
            </a-button>
            <a-button v-if="canDownloadTemplate" @click="$emit('download-template')">模板下载</a-button>
          </a-space>
        </div>

        <div class="workbench-toolbar__right">
          <a-button @click="$emit('refresh')">刷新</a-button>
          <a-space
            v-if="canExport || canPrint || moreActionItems.length"
            class="module-action-toolbar"
            wrap
          >
            <a-button
              v-if="canExport"
              class="module-action-toolbar__button"
              @click="$emit('export')"
            >
              <DownloadOutlined />
              导出
            </a-button>
            <a-button
              v-if="canPrint"
              type="primary"
              class="module-action-toolbar__button"
              @click="$emit('print')"
            >
              <PrinterOutlined />
              打印
            </a-button>
            <a-dropdown v-if="moreActionItems.length" trigger="click">
              <a-button class="module-action-toolbar__button workbench-toolbar__more">
                <EllipsisOutlined />
                更多
              </a-button>
              <template #overlay>
                <a-menu @click="handleMoreMenuClick">
                  <a-menu-item v-for="item in moreActionItems" :key="item.key">
                    {{ item.label }}
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </a-space>
        </div>
      </div>

      <a-table
        row-key="id"
        :columns="tableColumns"
        :data-source="pagedOrders"
        :pagination="orderPagination"
        :loading="loadingOrders"
        @change="$emit('table-change', $event)"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'orderNo'">
            {{ record.orderNo }}
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)" class="status-tag">
              {{ moduleStatusLabel(record.status) }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space wrap>
              <a-button type="link" size="small" @click="openDetail(record.id)">详情</a-button>
              <a-button v-if="canEdit(record)" type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
              <a-button v-if="canSubmit(record)" type="link" size="small" @click="submitOrder(record.id)">提交</a-button>
              <a-button v-if="canApprove(record)" type="link" size="small" @click="$emit('approve-order', record.id)">通过</a-button>
              <a-button v-if="canReject(record)" type="link" size="small" @click="$emit('reject-order', record.id)">驳回</a-button>
              <a-tooltip v-if="approvalUnavailableTip(record)" :title="approvalUnavailableTip(record)">
                <a-button type="link" size="small" disabled>不可审批</a-button>
              </a-tooltip>
              <a-button v-if="canRemove(record)" danger type="link" size="small" @click="$emit('remove-order', record.id)">
                删除
              </a-button>
            </a-space>
          </template>
          <template v-else>
            {{ formatOrderCell(record, column) }}
          </template>
        </template>
      </a-table>
    </a-card>

    <a-drawer v-model:open="detailOpen" title="单据详情" width="1180" destroy-on-close>
      <template v-if="selectedOrderDetail">
        <div class="operations-detail-layout">
          <div class="operations-detail-main">
            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">基础信息</div>
              <div class="master-detail-list operations-detail-list">
                <div v-for="item in detailSummaryItems" :key="item.label" class="master-detail-item">
                  <span>{{ item.label }}</span>
                  <strong>{{ displayValue(item.value) }}</strong>
                </div>
              </div>
            </div>

            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">物资明细</div>
              <a-table
                row-key="__detailIndex"
                size="small"
                :columns="detailLineColumns"
                :data-source="detailLineRows"
                :pagination="false"
                :scroll="{ x: 920 }"
                :locale="{ emptyText: '暂无物资明细' }"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'index'">{{ record.__detailIndex + 1 }}</template>
                  <template v-else-if="column.key === 'quantity'">{{ formatQuantity(record.quantity) }}</template>
                  <template v-else-if="column.key === 'unitPrice'">{{ formatMoney(record.unitPrice) }}</template>
                  <template v-else-if="column.key === 'amount'">{{ formatMoney(record.amount) }}</template>
                  <template v-else>{{ displayValue(record[column.dataIndex || column.key]) }}</template>
                </template>
              </a-table>
            </div>

            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">金额数量汇总</div>
              <div class="operations-amount-summary">
                <div>
                  <span>明细行数</span>
                  <strong>{{ detailLineRows.length }}</strong>
                </div>
                <div>
                  <span>{{ detailAmountSummaryLabels.quantity }}</span>
                  <strong>{{ formatQuantity(detailTotalQuantity) }}</strong>
                </div>
                <div>
                  <span>{{ detailAmountSummaryLabels.amount }}</span>
                  <strong>{{ formatMoney(detailTotalAmount) }}</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="operations-detail-side">
            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">审核操作</div>
              <a-alert
                v-if="approvalUnavailableTip(selectedOrderDetail)"
                type="warning"
                show-icon
                :message="approvalUnavailableTip(selectedOrderDetail)"
                style="margin-bottom: 12px"
              />
              <a-textarea
                v-if="canReject(selectedOrderDetail)"
                v-model:value="detailRejectReason"
                :rows="3"
                :maxlength="50"
                show-count
                placeholder="请输入驳回原因"
                style="margin-bottom: 12px"
              />
              <a-space wrap>
                <a-button
                  type="primary"
                  :disabled="!canApprove(selectedOrderDetail)"
                  @click="$emit('approve-order', selectedOrderDetail.id)"
                >
                  审核通过
                </a-button>
                <a-button
                  danger
                  :disabled="!canReject(selectedOrderDetail)"
                  @click="$emit('reject-order', selectedOrderDetail.id, detailRejectReason)"
                >
                  驳回
                </a-button>
                <a-button @click="detailOpen = false">关闭</a-button>
              </a-space>
            </div>

            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">流程时间线</div>
              <a-timeline size="small" class="operations-detail-timeline">
                <a-timeline-item v-for="item in timelineData?.timeline || []" :key="`${item.time}-${item.action}`">
                  <div class="operations-detail-row">
                    <strong>{{ timelineTitle(item) }}</strong>
                    <span>{{ formatDateTime(item.time) }}</span>
                  </div>
                  <div class="page-description">{{ timelineDescription(item) }}</div>
                </a-timeline-item>
              </a-timeline>
            </div>

            <div class="operations-detail-panel">
              <div class="operations-detail-panel__title">审批进度</div>
              <a-list :data-source="timelineData?.approvals || []" size="small" :locale="{ emptyText: '暂无审批记录' }">
                <template #renderItem="{ item }">
                  <a-list-item>
                    <a-list-item-meta
                      :title="`${item.nodeName || `节点 ${item.approvalNode}`} / ${item.approvalMode === 'parallel' ? '并行' : '串行'}`"
                      :description="`${(item.approvers || []).join(', ') || '-'} / ${approvalResultLabelText(item)}`"
                    />
                  </a-list-item>
                </template>
              </a-list>
            </div>

            <div v-if="currentModule === 'requisition'" class="operations-detail-panel">
              <div class="operations-detail-panel__title">自动分流结果</div>
              <div class="routing-summary">
                <div class="routing-summary__metrics">
                  <div>
                    <strong>{{ routeSummary.total }}</strong>
                    <span>已分流请领</span>
                  </div>
                  <div>
                    <strong>{{ routeSummary.stockOut }}</strong>
                    <span>转出库</span>
                  </div>
                  <div>
                    <strong>{{ routeSummary.purchase }}</strong>
                    <span>转采购</span>
                  </div>
                </div>
                <a-list
                  :data-source="selectedOrderRouteResults"
                  size="small"
                  :locale="{ emptyText: '当前单据暂无分流结果' }"
                >
                  <template #renderItem="{ item }">
                    <a-list-item>
                      <a-list-item-meta
                        :title="item.type === 'stockOut' ? '分流到一级库出库' : '分流到采购订单'"
                        :description="`${item.orderNo} / ${statusLabel(item.status)}`"
                      />
                    </a-list-item>
                  </template>
                </a-list>
              </div>
            </div>
          </div>
        </div>
      </template>
      <a-empty v-else description="正在加载单据详情" />
    </a-drawer>

    <a-drawer
      v-if="canManageWorkflow"
      v-model:open="workflowOpen"
      title="审批流程配置"
      width="960"
      destroy-on-close
    >
      <a-table
        row-key="node"
        size="small"
        :columns="workflowColumns"
        :data-source="workflow"
        :pagination="false"
        :scroll="{ x: 850 }"
      >
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'node'">
            <a-input-number v-model:value="record.node" :min="1" style="width: 100%" />
          </template>
          <template v-else-if="column.key === 'name'">
            <a-input v-model:value="record.name" />
          </template>
          <template v-else-if="column.key === 'approvers'">
            <a-select
              v-model:value="record.approvers"
              mode="multiple"
              show-search
              :options="workflowApproverOptions"
              :filter-option="filterApproverOption"
              placeholder="请选择审批人"
              style="width: 100%"
              @change="$emit('update-approvers', index, $event)"
              @search="$emit('search-approvers', $event)"
            />
          </template>
          <template v-else-if="column.key === 'mode'">
            <a-select v-model:value="record.mode" :options="workflowModeOptions" />
          </template>
          <template v-else-if="column.key === 'approvalTimeLimit'">
            <a-input-number v-model:value="record.approvalTimeLimit" :min="1" style="width: 100%" />
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-button type="link" danger size="small" @click="$emit('remove-workflow-node', index)">删除</a-button>
          </template>
        </template>
      </a-table>
      <div class="table-toolbar" style="margin-top: 12px">
        <a-button @click="$emit('add-workflow-node')">新增节点</a-button>
        <a-button type="primary" @click="$emit('save-workflow')">保存流程</a-button>
      </div>
    </a-drawer>

    <a-drawer v-if="canViewLogs" v-model:open="logOpen" title="业务日志" width="760" destroy-on-close>
      <a-list :data-source="logs" size="small" :loading="loadingLogs" :locale="{ emptyText: '暂无业务日志' }">
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta :title="logOperateTypeLabel(item.operateType)" :description="businessLogDescription(item)" />
          </a-list-item>
        </template>
      </a-list>
    </a-drawer>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import {
  DownOutlined,
  DownloadOutlined,
  EllipsisOutlined,
  PrinterOutlined,
  UpOutlined,
} from "@ant-design/icons-vue";
import { formatDateTime } from "../../utils/date";
import { formatLogContent, formatLogTarget, logOperateTypeLabel } from "../../utils/logDisplay";

const props = defineProps({
  currentModule: { type: String, default: "" },
  filters: { type: Object, required: true },
  queryFields: { type: Array, default: () => [] },
  tableColumns: { type: Array, default: () => [] },
  actionActor: { type: String, default: "" },
  statusOptions: { type: Array, default: () => [] },
  modeOptions: { type: Array, default: () => [] },
  pagedOrders: { type: Array, default: () => [] },
  orderPagination: { type: Object, default: () => ({}) },
  loadingOrders: { type: Boolean, default: false },
  workflowColumns: { type: Array, default: () => [] },
  workflow: { type: Array, default: () => [] },
  workflowModeOptions: { type: Array, default: () => [] },
  workflowApproverOptions: { type: Array, default: () => [] },
  logs: { type: Array, default: () => [] },
  loadingLogs: { type: Boolean, default: false },
  routeSummary: {
    type: Object,
    default: () => ({ total: 0, stockOut: 0, purchase: 0 }),
  },
  selectedOrderRouteResults: { type: Array, default: () => [] },
  selectedOrderDetail: { type: Object, default: null },
  detailSummaryItems: { type: Array, default: () => [] },
  timelineData: { type: Object, default: null },
  formatOrderCell: { type: Function, required: true },
  statusColor: { type: Function, required: true },
  statusLabel: { type: Function, required: true },
  canEdit: { type: Function, required: true },
  canSubmit: { type: Function, required: true },
  canApprove: { type: Function, required: true },
  canReject: { type: Function, required: true },
  canRemove: { type: Function, required: true },
  approvalUnavailableTip: { type: Function, default: () => "" },
  canCreate: { type: Boolean, default: false },
  createLabel: { type: String, default: "新增单据" },
  canExport: { type: Boolean, default: true },
  canPrint: { type: Boolean, default: true },
  canDownloadTemplate: { type: Boolean, default: true },
  supportsTemplateDesign: { type: Boolean, default: false },
  canManageWorkflow: { type: Boolean, default: true },
  canViewLogs: { type: Boolean, default: true },
});

const emit = defineEmits([
  "query",
  "reset",
  "refresh",
  "create",
  "export",
  "print",
  "download-template",
  "open-template-designer",
  "open-template-manager",
  "refresh-logs",
  "table-change",
  "edit",
  "submit-order",
  "approve-order",
  "reject-order",
  "remove-order",
  "update-approvers",
  "search-approvers",
  "add-workflow-node",
  "remove-workflow-node",
  "save-workflow",
  "update:actionActor",
  "inspect-order",
]);

const detailOpen = ref(false);
const detailRejectReason = ref("");
const workflowOpen = ref(false);
const logOpen = ref(false);
const showAdvanced = ref(false);

const dateRangeValue = computed({
  get: () => {
    if (!props.filters.startDate && !props.filters.endDate) return [];
    return [props.filters.startDate || null, props.filters.endDate || null];
  },
  set: (value) => {
    const [startDate, endDate] = Array.isArray(value) ? value : [];
    props.filters.startDate = startDate || "";
    props.filters.endDate = endDate || "";
  },
});

const detailLineColumns = computed(() => {
  const quantityTitle = props.currentModule === "stockCheck" ? "盘点数量" : "数量";
  const priceTitle = props.currentModule === "stockCheck" ? "盘点单价" : "单价";
  const amountTitle = props.currentModule === "stockCheck" ? "盘点金额" : "金额";
  return [
    { title: "序号", key: "index", width: 70, fixed: "left" },
    { title: "物资编码", key: "materialCode", dataIndex: "materialCode", width: 140 },
    { title: "物资名称", key: "materialName", dataIndex: "materialName", width: 180 },
    { title: "规格", key: "specification", dataIndex: "specification", width: 120 },
    { title: "单位", key: "unit", dataIndex: "unit", width: 90 },
    { title: quantityTitle, key: "quantity", width: 110 },
    { title: priceTitle, key: "unitPrice", width: 110 },
    { title: amountTitle, key: "amount", width: 120 },
    { title: "备注", key: "remark", dataIndex: "remark", width: 180 },
  ];
});

function normalizeDetailLine(line, index) {
  const quantity = props.currentModule === "stockCheck"
    ? line.actualQuantity ?? line.quantity
    : line.quantity;
  const unitPrice = props.currentModule === "stockCheck"
    ? line.actualPrice ?? line.unitPrice
    : line.unitPrice;
  const amount = props.currentModule === "stockCheck"
    ? line.actualAmount ?? line.amount
    : line.amount;
  return {
    ...line,
    __detailIndex: index,
    quantity,
    unitPrice,
    amount,
  };
}

const detailLineRows = computed(() =>
  (props.selectedOrderDetail?.lines || []).map((line, index) => normalizeDetailLine(line, index))
);

const detailAmountSummaryLabels = computed(() => {
  const maps = {
    stockIn: { quantity: "入库总数量", amount: "入库总金额" },
    stockOut: { quantity: "出库总数量", amount: "出库总金额" },
    stockCheck: { quantity: "盘点总数量", amount: "差异金额" },
    returnOrder: { quantity: "退货总数量", amount: "退货总金额" },
    lossOrder: { quantity: "报损总数量", amount: "报损总金额" },
    overflowOrder: { quantity: "报溢总数量", amount: "报溢总金额" },
  };
  return maps[props.currentModule] || { quantity: "总数量", amount: "总金额" };
});

const detailTotalQuantity = computed(() =>
  Number(
    props.currentModule === "stockCheck"
      ? detailLineRows.value.reduce((sum, line) => sum + Number(line.quantity || 0), 0)
      : props.selectedOrderDetail?.totalQuantity ?? detailLineRows.value.reduce((sum, line) => sum + Number(line.quantity || 0), 0)
  )
);
const detailTotalAmount = computed(() =>
  Number(
    props.currentModule === "stockCheck"
      ? props.selectedOrderDetail?.differenceAmount ?? props.selectedOrderDetail?.totalAmount ?? detailLineRows.value.reduce((sum, line) => sum + Number(line.amount || 0), 0)
      : props.selectedOrderDetail?.totalAmount ?? detailLineRows.value.reduce((sum, line) => sum + Number(line.amount || 0), 0)
  )
);

function moduleStatusLabel(status) {
  if (props.currentModule === "stockCheck" && status === "approving") return "已盘点待审核";
  return props.statusLabel(status);
}

watch(
  () => props.selectedOrderDetail?.id,
  (id) => {
    if (id) detailOpen.value = true;
  }
);

const advancedQueryFields = computed(() => {
  const fields = [];

  if (props.modeOptions.length) {
    fields.push({
      key: "mode",
      label: "来源方式",
      type: "select",
      options: props.modeOptions,
      placeholder: "全部来源",
    });
  }

  return [...fields, ...(props.queryFields || [])];
});

const hasAdvancedFilters = computed(() => advancedQueryFields.value.length > 0);
const moreActionItems = computed(() => {
  const items = [];

  if (props.supportsTemplateDesign) {
    items.push(
      { key: "template-designer", label: "模板设计" },
      { key: "template-manager", label: "模板管理" }
    );
  }

  if (props.canManageWorkflow) {
    items.push({ key: "workflow", label: "审批配置" });
  }

  if (props.canViewLogs) {
    items.push({ key: "logs", label: "业务日志" });
  }

  return items;
});

function toggleAdvanced() {
  showAdvanced.value = !showAdvanced.value;
}

function filterApproverOption(input, option) {
  return String(option?.label || option?.value || "")
    .toLowerCase()
    .includes(String(input || "").toLowerCase());
}

function displayValue(value) {
  if (value === undefined || value === null || value === "") return "-";
  return value;
}

function formatNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toFixed(2) : "0.00";
}

function formatQuantity(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toLocaleString("zh-CN") : "0";
}

function formatMoney(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toFixed(2) : "0.00";
}

function openDetail(id) {
  detailRejectReason.value = "";
  detailOpen.value = true;
  emit("inspect-order", id);
}

function submitOrder(id) {
  detailOpen.value = false;
  emit("submit-order", id);
}

function openLogDrawer() {
  logOpen.value = true;
  emit("refresh-logs");
}

function businessLogDescription(item) {
  return [item?.actor || "-", formatLogTarget(item), formatLogContent(item?.operateContent, item)]
    .filter((segment) => segment && segment !== "-")
    .join(" | ") || "-";
}

function handleMoreMenuClick({ key }) {
  if (key === "template-designer") {
    emit("open-template-designer");
    return;
  }

  if (key === "template-manager") {
    emit("open-template-manager");
    return;
  }

  if (key === "workflow") {
    workflowOpen.value = true;
    return;
  }

  if (key === "logs") {
    openLogDrawer();
  }
}

function timelineTitle(item) {
  const actionLabel = props.statusLabel(item?.action);
  if (actionLabel && actionLabel !== item?.action) {
    return actionLabel;
  }

  return {
    Draft: "草稿",
    Approving: "审核中",
    Approved: "已审核",
    Rejected: "驳回",
    Cancelled: "已取消",
    Completed: "已完成",
    "Inventory Sync Error": "库存同步异常",
  }[item?.label] || (/[\u3400-\u9fff]/.test(String(item?.label || "")) ? item.label : "-");
}

function workflowNodeDisplayName(nodeOrder) {
  const nodeNumber = Number(nodeOrder);
  if (!Number.isFinite(nodeNumber)) return "";
  const approval = (props.timelineData?.approvals || []).find((item) => Number(item.approvalNode) === nodeNumber);
  const nodeName = String(approval?.nodeName || "").trim();
  return nodeName || `节点 ${nodeNumber}`;
}

function approvedWorkflowNodeDisplayName(item) {
  const approvals = (props.timelineData?.approvals || [])
    .filter((approval) => approval.approvalResult === "approved")
    .sort((left, right) => Number(right.approvalNode || 0) - Number(left.approvalNode || 0));
  if (!approvals.length) return "";
  const actor = String(item?.actor || "").trim();
  const time = String(item?.time || "").slice(0, 19);
  const matched = approvals.find((approval) =>
    (!actor || String(approval.actor || "").trim() === actor) &&
    (!time || String(approval.approvalTime || "").slice(0, 19) === time)
  );
  const approval = matched || approvals[0];
  const nodeName = String(approval?.nodeName || "").trim();
  return nodeName || workflowNodeDisplayName(approval?.approvalNode);
}

function translateTimelineRemark(item) {
  const rawRemark = String(item?.remark || "").trim();
  if (!rawRemark) return "";

  if (item?.action === "rejected") {
    return `驳回原因：${rawRemark}`;
  }

  if (rawRemark === "Order created") return "单据已创建";
  if (rawRemark === "Stock check created") return "盘点单已创建";
  if (rawRemark === "Return order created") return "退货单已创建";
  if (rawRemark === "Loss order created") return "报损单已创建";
  if (rawRemark === "Overflow order created") return "报溢单已创建";
  if (rawRemark === "Order updated") return "单据已更新";
  if (rawRemark === "Order deleted") return "单据已删除";
  if (rawRemark === "Submitted to workflow") return "已提交审批流程";
  if (item?.action === "approved") {
    const nodeName = approvedWorkflowNodeDisplayName(item);
    const normalizedRemark = rawRemark === "Approved" || rawRemark === "审批通过" ? "" : rawRemark;
    if (nodeName && !rawRemark.includes(nodeName)) {
      return `${nodeName} 已通过${normalizedRemark ? `：${normalizedRemark}` : ""}`;
    }
    if (rawRemark === "Approved") return "审批通过";
  }

  const waitingMatch = rawRemark.match(/^Node\s+(\d+)\s+approved\s+by\s+(.+),\s+waiting\s+for\s+others$/i);
  if (waitingMatch) {
    return `${workflowNodeDisplayName(waitingMatch[1])} 已由 ${waitingMatch[2]} 审批通过，等待其他审批人`;
  }

  const approvedMatch = rawRemark.match(/^Node\s+(\d+)\s+approved$/i);
  if (approvedMatch) {
    return `${workflowNodeDisplayName(approvedMatch[1])} 审批通过`;
  }

  const waitingChineseMatch = rawRemark.match(/^节点\s*(\d+)\s*已通过，等待其他审批人$/);
  if (waitingChineseMatch) {
    return `${workflowNodeDisplayName(waitingChineseMatch[1])} 已通过，等待其他审批人`;
  }

  const approvedChineseMatch = rawRemark.match(/^节点\s*(\d+)\s*已通过$/);
  if (approvedChineseMatch) {
    return `${workflowNodeDisplayName(approvedChineseMatch[1])} 已通过`;
  }

  const stockOutMatch = rawRemark.match(/^Stock-out\s+(.+)\s+approved$/i);
  if (stockOutMatch) {
    return `出库单 ${stockOutMatch[1]} 已审核通过`;
  }

  return /[\u3400-\u9fff]/.test(rawRemark) ? rawRemark : "流程记录";
}

function timelineDescription(item) {
  const parts = [];
  const rawActor = String(item?.actor || "").trim();
  const actor = rawActor === "system" ? "系统" : rawActor;
  const remark = translateTimelineRemark(item);

  if (actor) {
    parts.push(actor);
  }

  if (remark) {
    parts.push(remark);
  }

  return parts.join(" / ") || "-";
}

function approvalResultLabelLegacy(item) {
  if (item.rejectReason) {
    return `驳回 / ${item.actor || "-"} / ${item.rejectReason}`;
  }
  if (item.approvalResult === "approved") {
    return `通过 / ${item.actor || "-"} / ${formatDateTime(item.approvalTime)}`;
  }
  if (item.active === 1) {
    return "待当前节点审批";
  }
  return "待处理";
}

function approvalResultLabel(item) {
  const approverStatuses = Array.isArray(item.approverStatuses) ? item.approverStatuses : [];
  const approvedUsers = approverStatuses
    .filter((entry) => entry.approvalResult === "approved")
    .map((entry) => entry.approver);
  const pendingUsers = approverStatuses
    .filter((entry) => !entry.approvalResult)
    .map((entry) => entry.approver);

  if (item.rejectReason) {
    return `驳回 / ${item.actor || "-"} / ${item.rejectReason}`;
  }
  if (item.approvalResult === "approved") {
    if (item.approvalMode === "parallel" && approvedUsers.length > 1) {
      return `会签通过 / ${approvedUsers.join(", ")} / ${formatDateTime(item.approvalTime)}`;
    }
    return `通过 / ${item.actor || "-"} / ${formatDateTime(item.approvalTime)}`;
  }
  if (item.active === 1 && item.approvalMode === "parallel" && approvedUsers.length) {
    return `${approvedUsers.join(", ")} 已通过 / 待 ${pendingUsers.join(", ") || "-"} 审批`;
  }
  if (item.active === 1) {
    return "待当前节点审批";
  }
  return "待处理";
}

function approvalResultLabelText(item) {
  return approvalResultLabel(item);
}
</script>

<style scoped>
.workbench-filter__action-col {
  display: flex;
  align-items: flex-end;
}

.workbench-filter__action-group {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 16px;
}

.workbench-filter__toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding-inline: 0;
}

.workbench-filter__advanced {
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.workbench-toolbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  margin-bottom: 26px;
}

.workbench-toolbar__left,
.workbench-toolbar__right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-height: 32px;
}

.workbench-toolbar__right {
  justify-content: flex-end;
}

.workbench-toolbar :deep(.ant-space),
.workbench-toolbar :deep(.ant-space-item) {
  display: flex;
  align-items: center;
  line-height: 1;
  margin-block: 0;
}

.workbench-toolbar :deep(.ant-btn) {
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding-block: 0;
  line-height: 1;
  vertical-align: middle;
}

.workbench-toolbar :deep(.ant-btn > span),
.workbench-toolbar :deep(.anticon) {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.module-action-toolbar {
  display: inline-flex;
  align-items: center;
}

.module-action-toolbar__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom:8px;
}

.workbench-toolbar__more {
  display: inline-flex;
  align-items: center;
}

.operations-detail-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.operations-detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 18px;
  align-items: start;
}

.operations-detail-main,
.operations-detail-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.operations-detail-panel {
  border: 1px solid #edf1f7;
  border-radius: 8px;
  background: #fff;
  padding: 14px;
}

.operations-detail-panel__title {
  font-weight: 600;
  margin-bottom: 12px;
}

.operations-detail-list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.operations-amount-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.operations-amount-summary > div {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 66px;
  padding: 12px;
  border: 1px solid #e8eef7;
  border-radius: 8px;
  background: #f8fbff;
}

.operations-amount-summary span {
  color: #667085;
  font-size: 12px;
}

.operations-amount-summary strong {
  font-size: 20px;
  line-height: 1.2;
}

.operations-detail-timeline {
  margin-top: 12px;
}

.routing-summary {
  margin-top: 12px;
}

.routing-summary__metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.routing-summary__metrics > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fafafa;
}

.routing-summary__metrics strong {
  font-size: 20px;
  line-height: 1;
}

.routing-summary__metrics span {
  font-size: 12px;
  color: #8c8c8c;
}

@media (max-width: 767px) {
  .workbench-filter__action-group {
    justify-content: flex-start;
  }

  .workbench-toolbar {
    grid-template-columns: 1fr;
  }

  .workbench-toolbar__right {
    justify-content: flex-start;
  }

  .routing-summary__metrics {
    grid-template-columns: 1fr;
  }

  .operations-detail-layout,
  .operations-detail-list,
  .operations-amount-summary {
    grid-template-columns: 1fr;
  }
}
</style>
