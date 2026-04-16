<template>
  <a-tabs v-model:activeKey="currentModuleValue" type="card" @change="$emit('switch-module', $event)">
    <a-tab-pane v-for="item in tabs" :key="item.key" :tab="item.label">
      <a-card :bordered="false" class="page-card query-card">
        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="关键字">
                <a-input v-model:value="filters.keyword" placeholder="单号 / 部门 / 人员 / 物资" allow-clear />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="状态">
                <a-select v-model:value="filters.status" allow-clear :options="statusOptions" placeholder="全部状态" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="来源方式">
                <a-select v-model:value="filters.mode" allow-clear :options="modeOptions" placeholder="全部来源" />
              </a-form-item>
            </a-col>
            <a-col v-for="field in queryFields" :key="field.key" :xs="24" :md="12" :xl="8">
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
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="开始日期">
                <a-date-picker v-model:value="filters.startDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="结束日期">
                <a-date-picker v-model:value="filters.endDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="操作人">
                <a-input v-model:value="actionActorValue" placeholder="如 manager_1 / admin_01" />
              </a-form-item>
            </a-col>
          </a-row>
          <div class="table-toolbar">
            <a-button type="primary" @click="$emit('query')">查询</a-button>
            <a-button @click="$emit('reset')">重置</a-button>
            <a-button @click="$emit('export')">导出</a-button>
            <a-button @click="$emit('print')">打印</a-button>
            <a-button @click="$emit('download-template')">模板下载</a-button>
            <a-button @click="$emit('refresh-logs')">刷新日志</a-button>
          </div>
        </a-form>
      </a-card>

      <a-row :gutter="16">
        <a-col :xs="24" :xl="15">
          <a-card :bordered="false" class="page-card">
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
                  <a-button type="link" size="small" @click="$emit('inspect-order', record.id)">
                    {{ record.orderNo }}
                  </a-button>
                </template>
                <template v-else-if="column.key === 'status'">
                  <a-tag :color="statusColor(record.status)" class="status-tag">
                    {{ statusLabel(record.status) }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'actions'">
                  <a-space wrap>
                    <a-button v-if="canEdit(record)" type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
                    <a-button v-if="canSubmit(record)" type="link" size="small" @click="$emit('submit-order', record.id)">提交</a-button>
                    <a-button v-if="canApprove(record)" type="link" size="small" @click="$emit('approve-order', record.id)">通过</a-button>
                    <a-button v-if="canReject(record)" type="link" size="small" @click="$emit('reject-order', record.id)">驳回</a-button>
                    <a-button type="link" size="small" @click="$emit('timeline', record.id)">跟踪</a-button>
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
        </a-col>

        <a-col :xs="24" :xl="9">
          <a-card :bordered="false" class="page-card" title="单据详情">
            <template v-if="selectedOrderDetail">
              <div class="master-detail-list">
                <div v-for="item in detailSummaryItems" :key="item.label" class="master-detail-item">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value || "-" }}</strong>
                </div>
              </div>

              <a-divider style="margin: 16px 0 12px" />

              <div class="operations-detail-section">
                <strong>流程时间线</strong>
                <a-timeline size="small" style="margin-top: 12px">
                  <a-timeline-item v-for="item in timelineData?.timeline || []" :key="`${item.time}-${item.action}`">
                    <div class="operations-detail-row">
                      <strong>{{ item.label || statusLabel(item.action) }}</strong>
                      <span>{{ item.time || "-" }}</span>
                    </div>
                    <div class="page-description">{{ item.actor || "-" }}{{ item.remark ? ` / ${item.remark}` : "" }}</div>
                  </a-timeline-item>
                </a-timeline>
              </div>

              <div class="operations-detail-section">
                <strong>审批进度</strong>
                <a-list :data-source="timelineData?.approvals || []" size="small" :locale="{ emptyText: '暂无审批记录' }">
                  <template #renderItem="{ item }">
                    <a-list-item>
                      <a-list-item-meta
                        :title="`${item.nodeName || `节点 ${item.approvalNode}`} / ${item.approvalMode === 'parallel' ? '并行' : '串行'}`"
                        :description="`${(item.approvers || []).join(', ') || '-'} / ${approvalResultLabel(item)}`"
                      />
                    </a-list-item>
                  </template>
                </a-list>
              </div>
            </template>
            <a-empty v-else description="点击左侧单号查看单据详情" />
          </a-card>

          <a-card
            v-if="currentModule === 'requisition'"
            :bordered="false"
            class="page-card"
            title="自动分流结果"
          >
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

              <div class="routing-summary__caption">
                {{ selectedOrderLabel ? `当前查看：${selectedOrderLabel}` : "点击左侧单号可查看具体分流明细" }}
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
          </a-card>

          <a-card :bordered="false" class="page-card" title="审批流程配置">
            <a-table row-key="node" size="small" :columns="workflowColumns" :data-source="workflow" :pagination="false">
              <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'node'">
                  <a-input-number v-model:value="record.node" :min="1" style="width: 100%" />
                </template>
                <template v-else-if="column.key === 'name'">
                  <a-input v-model:value="record.name" />
                </template>
                <template v-else-if="column.key === 'approvers'">
                  <a-input :value="record.approversText" @change="$emit('update-approvers', index, $event.target.value)" />
                </template>
                <template v-else-if="column.key === 'mode'">
                  <a-select v-model:value="record.mode" :options="workflowModeOptions" />
                </template>
              </template>
            </a-table>
            <div class="table-toolbar" style="margin-top: 12px">
              <a-button @click="$emit('add-workflow-node')">新增节点</a-button>
              <a-button type="primary" @click="$emit('save-workflow')">保存流程</a-button>
            </div>
          </a-card>

          <a-card :bordered="false" class="page-card" title="状态跟踪提示">
            <a-list :data-source="statusTips" size="small">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta :title="item.title" :description="item.description" />
                </a-list-item>
              </template>
            </a-list>
          </a-card>

          <a-card :bordered="false" class="page-card" title="业务日志">
            <a-list :data-source="logs.slice(0, 8)" size="small" :loading="loadingLogs">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta :title="item.operateType" :description="`${item.actor} | ${item.operateContent}`" />
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </a-tab-pane>
  </a-tabs>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  tabs: { type: Array, default: () => [] },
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
  logs: { type: Array, default: () => [] },
  loadingLogs: { type: Boolean, default: false },
  routeSummary: {
    type: Object,
    default: () => ({ total: 0, stockOut: 0, purchase: 0 }),
  },
  selectedOrderLabel: { type: String, default: "" },
  selectedOrderRouteResults: { type: Array, default: () => [] },
  selectedOrderDetail: { type: Object, default: null },
  detailSummaryItems: { type: Array, default: () => [] },
  timelineData: { type: Object, default: null },
  formatOrderCell: { type: Function, required: true },
  statusColor: { type: Function, required: true },
  statusLabel: { type: Function, required: true },
  statusTips: { type: Array, default: () => [] },
  canEdit: { type: Function, required: true },
  canSubmit: { type: Function, required: true },
  canApprove: { type: Function, required: true },
  canReject: { type: Function, required: true },
  canRemove: { type: Function, required: true },
});

const emit = defineEmits([
  "switch-module",
  "query",
  "reset",
  "export",
  "print",
  "download-template",
  "refresh-logs",
  "table-change",
  "edit",
  "submit-order",
  "approve-order",
  "reject-order",
  "timeline",
  "remove-order",
  "update-approvers",
  "add-workflow-node",
  "save-workflow",
  "update:actionActor",
  "inspect-order",
]);

const currentModuleValue = computed({
  get: () => props.currentModule,
  set: (value) => emit("switch-module", value),
});

const actionActorValue = computed({
  get: () => props.actionActor,
  set: (value) => emit("update:actionActor", value),
});

function approvalResultLabel(item) {
  if (item.rejectReason) {
    return `驳回 / ${item.actor || "-"} / ${item.rejectReason}`;
  }
  if (item.approvalResult === "approved") {
    return `通过 / ${item.actor || "-"} / ${item.approvalTime || "-"}`;
  }
  if (item.active === 1) {
    return "待当前节点审批";
  }
  return "待处理";
}
</script>
