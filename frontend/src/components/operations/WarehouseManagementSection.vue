<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar" style="margin-bottom: 12px">
      <div>
        <h3 class="page-title" style="font-size: 18px">{{ viewMeta.title }}</h3>
        <p class="page-description">{{ viewMeta.description }}</p>
      </div>
      <a-space wrap>
        <a-button @click="$emit('refresh')">刷新全部</a-button>
      </a-space>
    </div>

    <template v-if="currentView === 'overview'">
      <a-card size="small" title="查询条件" :bordered="false" style="margin-bottom: 16px">
        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="库房">
                <a-select v-model:value="warehouseOverviewFilters.warehouseCode" :options="warehouseOptions" allow-clear show-search />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="库房名称 / 编码">
                <a-input v-model:value="warehouseOverviewFilters.keyword" placeholder="请输入关键字" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="月结状态">
                <a-select v-model:value="warehouseOverviewFilters.status" :options="warehouseStatusOptions" allow-clear />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="3">
              <a-form-item label="开始日期">
                <a-date-picker v-model:value="warehouseOverviewFilters.startDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="3">
              <a-form-item label="结束日期">
                <a-date-picker v-model:value="warehouseOverviewFilters.endDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <div class="table-toolbar">
            <a-button @click="$emit('reset-warehouse-overview-filters')">重置</a-button>
          </div>
        </a-form>
      </a-card>

      <a-row :gutter="16">
        <a-col :xs="24" :xl="16">
          <a-card size="small" title="库房列表" :bordered="false">
            <a-table row-key="code" size="small" :pagination="false" :data-source="warehouseRows" :columns="warehouseColumns">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                  <a-tag :color="warehouseStatusColor(record.status)">{{ warehouseStatusLabel(record.status) }}</a-tag>
                </template>
                <template v-else-if="column.key === 'lastMonthlyTime'">
                  <span class="datetime-cell">{{ formatDateTime(record.lastMonthlyTime) }}</span>
                </template>
                <template v-else-if="column.key === 'warningCount'">
                  <a-badge :count="record.warningCount" :number-style="{ backgroundColor: record.warningCount ? '#fa8c16' : '#52c41a' }" />
                </template>
                <template v-else-if="column.key === 'actions'">
                  <a-space size="small" wrap>
                    <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'monthly', record.code)">月结</a-button>
                    <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'audit', record.code)">核查</a-button>
                    <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'alerts', record.code)">预警</a-button>
                  </a-space>
                </template>
              </template>
            </a-table>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="8">
          <a-card size="small" title="批量操作" :bordered="false">
            <a-form layout="vertical">
              <a-form-item label="目标库房">
                <a-select
                  v-model:value="warehouseBatchForm.warehouseCodes"
                  mode="multiple"
                  :options="warehouseOptions"
                  placeholder="请选择库房"
                />
              </a-form-item>
              <a-form-item label="暂封 / 解封">
                <a-radio-group v-model:value="warehouseBatchForm.action">
                  <a-radio-button value="seal">批量暂封</a-radio-button>
                  <a-radio-button value="unseal">批量解封</a-radio-button>
                </a-radio-group>
              </a-form-item>
              <div class="table-toolbar" style="margin-bottom: 16px">
                <a-button type="primary" @click="$emit('run-batch-warehouse-action')">执行批量状态操作</a-button>
              </div>

              <a-divider style="margin: 12px 0" />

              <a-form-item label="批量配置方式">
                <a-radio-group v-model:value="warehouseBatchForm.targetType">
                  <a-radio-button value="material">按物资</a-radio-button>
                  <a-radio-button value="category">按分类</a-radio-button>
                </a-radio-group>
              </a-form-item>
              <a-form-item label="批量设置预警物资">
                <a-select
                  v-if="warehouseBatchForm.targetType !== 'category'"
                  v-model:value="warehouseBatchForm.materialCode"
                  :options="materialOptions"
                  allow-clear
                  show-search
                />
                <a-select
                  v-else
                  v-model:value="warehouseBatchForm.materialCategory"
                  :options="materialCategoryOptions"
                  allow-clear
                  placeholder="请选择物资分类"
                />
              </a-form-item>
              <a-row :gutter="12">
                <a-col :span="12">
                  <a-form-item label="下限">
                    <a-input-number v-model:value="warehouseBatchForm.minQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="上限">
                    <a-input-number v-model:value="warehouseBatchForm.maxQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button @click="$emit('apply-batch-warning-config')">批量设置库存上下限</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else-if="currentView === 'monthly'">
      <a-row :gutter="16">
        <a-col :xs="24" :xl="10">
          <a-card size="small" title="月结操作区" :bordered="false">
            <a-alert
              v-if="!canReverseMonthlyAction"
              type="info"
              show-icon
              message="反月结仅超级管理员可执行"
              style="margin-bottom: 16px"
            />
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :span="12">
                  <a-form-item label="库房">
                    <a-select v-model:value="monthlyForm.warehouseCode" :options="warehouseOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="monthlyForm.action" :options="availableMonthlyActionOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="月份">
                    <a-date-picker v-model:value="monthlyForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作说明">
                    <a-input v-model:value="monthlyForm.remark" placeholder="请输入操作说明" />
                  </a-form-item>
                </a-col>
                <a-col v-if="monthlyForm.action === 'seal'" :span="12">
                  <a-form-item label="暂封截止日期">
                    <a-date-picker v-model:value="monthlyForm.sealUntil" value-format="YYYY-MM-DD" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
              <p v-if="monthlyForm.action === 'seal'" class="page-description" style="margin-bottom: 12px">
                到达截止日期后，系统将按规则自动解除暂封。
              </p>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('submit-monthly')">执行操作</a-button>
                <a-button @click="$emit('reset-monthly-form')">取消</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="14">
          <a-card size="small" title="月结记录列表" :bordered="false">
            <div class="table-toolbar">
              <a-button @click="exportMonthlyReport">导出月结报表</a-button>
              <a-button @click="printMonthlyReport">打印月结报表</a-button>
            </div>
            <a-table row-key="id" size="small" :pagination="false" :data-source="monthlyRecords" :columns="monthlyColumns">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'">{{ modeLabel(record.action) }}</template>
                <template v-else-if="column.key === 'operateTime'">
                  <span class="datetime-cell">{{ formatDateTime(record.operateTime) }}</span>
                </template>
                <template v-else-if="column.key === 'status'">
                  <a-tag :color="record.status === 'success' ? 'green' : 'blue'">{{ statusLabel(record.status) }}</a-tag>
                </template>
                <template v-else-if="column.key === 'report'">
                  <a-button v-if="record.reportUrl" type="link" size="small" @click="openMonthlyReport(record)">查看报表</a-button>
                  <span v-else class="page-description">-</span>
                </template>
              </template>
            </a-table>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else-if="currentView === 'audit'">
      <a-row :gutter="16">
        <a-col :xs="24" :xl="8">
          <a-card size="small" title="核查条件区" :bordered="false">
            <a-form layout="vertical">
              <a-form-item label="核查库房">
                <a-select v-model:value="auditForm.warehouseCode" :options="warehouseOptions" allow-clear />
              </a-form-item>
              <a-form-item label="核查范围">
                <a-radio-group v-model:value="auditForm.scope">
                  <a-radio value="warehouse">当前库房</a-radio>
                  <a-radio value="all">全部业务</a-radio>
                </a-radio-group>
              </a-form-item>
              <a-form-item label="核查类型">
                <a-input v-model:value="auditForm.checkType" disabled />
              </a-form-item>
              <a-form-item label="核查月份">
                <a-date-picker v-model:value="auditForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
              </a-form-item>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('run-check')">重新核查</a-button>
                <a-button @click="exportCheckReport">导出核查报告</a-button>
                <a-button @click="printCheckReport">打印核查报告</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="16">
          <a-card size="small" title="核查结果区" :bordered="false">
            <a-list :data-source="checkReports" item-layout="vertical">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="item.result === 'abnormal' ? '存在异常业务' : '核查完成'"
                    :description="`${formatDateTime(item.checkTime)} / 异常 ${item.issues?.length || 0} 条 / ${item.warehouseCode || '全部库房'}`"
                  />
                  <div class="warehouse-audit-result">
                    <a-tag :color="item.result === 'abnormal' ? 'orange' : 'green'">
                      {{ item.result === 'abnormal' ? '异常待处理' : '核查通过' }}
                    </a-tag>
                    <span class="page-description">{{ item.suggestion || "无处理建议" }}</span>
                  </div>
                  <div class="warehouse-issue-list">
                    <a-button
                      v-for="issue in item.issues || []"
                      :key="`${issue.moduleKey}-${issue.orderNo}`"
                      type="link"
                      size="small"
                      class="warehouse-issue-link"
                      @click="$emit('open-issue', issue)"
                    >
                      {{ formatIssue(issue) }}
                    </a-button>
                    <span v-if="!(item.issues || []).length" class="page-description">未发现异常业务。</span>
                  </div>
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else>
      <a-tabs v-model:activeKey="warningFilters.activeTab">
        <a-tab-pane key="records" tab="预警列表">
          <a-card size="small" title="筛选条件" :bordered="false" style="margin-bottom: 16px">
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="关键字">
                    <a-input v-model:value="warningFilters.keyword" placeholder="物资编码 / 库房" />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="状态">
                    <a-select v-model:value="warningFilters.status" :options="warningStatusOptions" allow-clear />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="库房">
                    <a-select v-model:value="warningFilters.warehouseCode" :options="warehouseOptions" allow-clear show-search />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="预警类型">
                    <a-select v-model:value="warningFilters.warningType" :options="warningTypeOptions" allow-clear />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('run-warnings')">预警扫描</a-button>
                <a-button @click="$emit('mark-selected-warning-handled')">批量处理</a-button>
                <a-button @click="$emit('remove-selected-warning-records')">批量删除记录</a-button>
                <a-button @click="exportWarningReport">导出预警报告</a-button>
                <a-button @click="printWarningReport">打印预警报告</a-button>
                <a-button @click="$emit('reset-warning-filters')">重置</a-button>
              </div>
            </a-form>
          </a-card>

          <a-list :data-source="warningRecords" size="small">
            <template #renderItem="{ item }">
              <a-list-item>
                <a-list-item-meta
                  :title="`${item.materialCode} / ${warningTypeLabel(item.warningType)}`"
                  :description="`${item.currentQty ?? '-'} / ${item.warehouseCode || '-'} / ${formatDateTime(item.warningTime)}`"
                />
                <template #extra>
                  <a-checkbox
                    :checked="selectedWarningRecordIds.includes(item.id)"
                    @change="(event) => toggleWarningRecordSelection(item.id, event.target.checked)"
                  >
                    选择
                  </a-checkbox>
                </template>
                <template #actions>
                  <a-tag :color="warningTagColor(item.warningType)">{{ warningTypeLabel(item.warningType) }}</a-tag>
                  <a-tag :color="item.status === 'handled' ? 'green' : 'orange'">{{ statusLabel(item.status) }}</a-tag>
                  <a-button v-if="item.status !== 'handled'" type="link" size="small" @click="$emit('mark-warning-handled', item.id)">
                    标记已处理
                  </a-button>
                  <a-button danger type="link" size="small" @click="$emit('remove-warning-record', item.id)">删除记录</a-button>
                </template>
              </a-list-item>
            </template>
          </a-list>
        </a-tab-pane>

        <a-tab-pane key="configs" tab="预警配置">
          <a-row :gutter="16">
            <a-col :xs="24" :xl="11">
              <a-card size="small" title="预警配置" :bordered="false">
                <a-form layout="vertical">
                  <a-row :gutter="16">
                    <a-col :span="12">
                      <a-form-item label="库房">
                        <a-select v-model:value="warningForm.warehouseCode" :options="warehouseOptions" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="物资">
                        <a-select v-model:value="warningForm.materialCode" :options="materialOptions" show-search />
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="最低库存">
                        <a-input-number v-model:value="warningForm.minQty" :min="0" :precision="2" style="width: 100%" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="最高库存">
                        <a-input-number v-model:value="warningForm.maxQty" :min="0" :precision="2" style="width: 100%" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <div class="table-toolbar">
                    <a-button type="primary" @click="$emit('submit-warning-config')">保存配置</a-button>
                    <a-button @click="$emit('run-warnings')">立即扫描</a-button>
                    <a-button @click="$emit('remove-selected-warning-configs')">批量删除配置</a-button>
                  </div>
                </a-form>

                <a-table
                  style="margin-top: 12px"
                  row-key="id"
                  size="small"
                  :columns="warningConfigColumns"
                  :data-source="pagedWarningConfigs"
                  :row-selection="warningConfigRowSelection"
                  :pagination="warningConfigPagination"
                  :loading="loading"
                  @change="$emit('warning-table-change', $event)"
                >
                  <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'minQty' || column.key === 'maxQty'">
                      <div class="number-cell">{{ record[column.key] }}</div>
                    </template>
                    <template v-else-if="column.key === 'actions'">
                      <a-button danger type="link" size="small" @click="$emit('remove-warning-config', record.id)">删除</a-button>
                    </template>
                  </template>
                </a-table>
              </a-card>
            </a-col>

            <a-col :xs="24" :xl="13">
              <a-card size="small" title="配置说明" :bordered="false">
                <div class="warehouse-alert-summary">
                  <div class="metric-cards metric-cards--embedded">
                    <a-card :bordered="false" class="metric-card">
                      <div class="metric-label">预警配置数</div>
                      <div class="metric-value">{{ warningConfigPagination.total || 0 }}</div>
                      <div class="page-description">当前筛选后的有效配置。</div>
                    </a-card>
                    <a-card :bordered="false" class="metric-card">
                      <div class="metric-label">待处理预警</div>
                      <div class="metric-value">{{ pendingWarnings }}</div>
                      <div class="page-description">建议优先处理低库存和持续未处理项。</div>
                    </a-card>
                  </div>
                  <a-list :data-source="warningRecords.slice(0, 6)" size="small" style="margin-top: 12px">
                    <template #renderItem="{ item }">
                      <a-list-item>
                        <a-list-item-meta
                          :title="`${item.materialCode} / ${warningTypeLabel(item.warningType)}`"
                          :description="`${item.warehouseCode || '-'} / ${statusLabel(item.status)}`"
                        />
                      </a-list-item>
                    </template>
                  </a-list>
                </div>
              </a-card>
            </a-col>
          </a-row>
        </a-tab-pane>
      </a-tabs>
    </template>
  </a-card>

  <a-modal
    :open="reportPreviewVisible"
    title="月结报表预览"
    width="720px"
    destroy-on-close
    @update:open="handleReportPreviewChange"
  >
    <template v-if="selectedMonthlyRecord">
      <div class="master-detail-list">
        <div class="master-detail-item">
          <span>库房</span>
          <strong>{{ selectedMonthlyRecord.warehouseCode || "-" }}</strong>
        </div>
        <div class="master-detail-item">
          <span>月份</span>
          <strong>{{ selectedMonthlyRecord.month || "-" }}</strong>
        </div>
        <div class="master-detail-item">
          <span>操作类型</span>
          <strong>{{ modeLabel(selectedMonthlyRecord.action) }}</strong>
        </div>
        <div class="master-detail-item">
          <span>操作人</span>
          <strong>{{ selectedMonthlyRecord.actor || "-" }}</strong>
        </div>
        <div class="master-detail-item">
          <span>状态</span>
          <strong>{{ statusLabel(selectedMonthlyRecord.status) }}</strong>
        </div>
        <div class="master-detail-item">
          <span>操作时间</span>
          <strong>{{ formatDateTime(selectedMonthlyRecord.operateTime) }}</strong>
        </div>
        <div class="master-detail-item">
          <span>报表文件</span>
          <strong>{{ selectedMonthlyRecord.reportUrl || "-" }}</strong>
        </div>
        <div class="master-detail-item">
          <span>操作说明</span>
          <strong>{{ selectedMonthlyRecord.remark || "-" }}</strong>
        </div>
      </div>
    </template>
    <a-empty v-else description="暂无报表数据" />
    <template #footer>
      <a-button @click="closeMonthlyReport">关闭</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, ref } from "vue";
import { formatDateTime } from "../../utils/date";

const warehouseColumns = [
  { title: "库房编码", dataIndex: "code", key: "code", width: 120 },
  { title: "库房名称", dataIndex: "name", key: "name", width: 180 },
  { title: "月结状态", key: "status", width: 120 },
  { title: "最近月结时间", dataIndex: "lastMonthlyTime", key: "lastMonthlyTime", width: 180 },
  { title: "待处理预警", key: "warningCount", width: 120 },
  { title: "操作", key: "actions", width: 180 },
];

const monthlyColumns = [
  { title: "月份", dataIndex: "month", key: "month", width: 100 },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode", width: 100 },
  { title: "操作类型", key: "action", width: 120 },
  { title: "操作人", dataIndex: "actor", key: "actor", width: 120 },
  { title: "操作时间", dataIndex: "operateTime", key: "operateTime", width: 180 },
  { title: "状态", key: "status", width: 90 },
  { title: "报表", key: "report", width: 100 },
];

const props = defineProps({
  currentView: { type: String, default: "overview" },
  monthlyForm: { type: Object, required: true },
  warehouseOverviewFilters: { type: Object, required: true },
  warehouseBatchForm: { type: Object, required: true },
  auditForm: { type: Object, required: true },
  warningForm: { type: Object, required: true },
  warningFilters: { type: Object, required: true },
  warehouseStatusOptions: { type: Array, default: () => [] },
  warningStatusOptions: { type: Array, default: () => [] },
  warningTypeOptions: { type: Array, default: () => [] },
  warehouseOptions: { type: Array, default: () => [] },
  warehouseRows: { type: Array, default: () => [] },
  materialOptions: { type: Array, default: () => [] },
  materialCategoryOptions: { type: Array, default: () => [] },
  monthlyActionOptions: { type: Array, default: () => [] },
  warningConfigColumns: { type: Array, default: () => [] },
  pagedWarningConfigs: { type: Array, default: () => [] },
  warningConfigPagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  monthlyRecords: { type: Array, default: () => [] },
  warningRecords: { type: Array, default: () => [] },
  selectedWarningRecordIds: { type: Array, default: () => [] },
  selectedWarningConfigIds: { type: Array, default: () => [] },
  checkReports: { type: Array, default: () => [] },
  modeLabel: { type: Function, required: true },
  statusLabel: { type: Function, required: true },
  warehouseStatusLabel: { type: Function, required: true },
  warehouseStatusColor: { type: Function, required: true },
  warningTypeLabel: { type: Function, required: true },
  canReverseMonthlyAction: { type: Boolean, default: false },
});

const emit = defineEmits([
  "refresh",
  "submit-monthly",
  "reset-monthly-form",
  "reset-warehouse-overview-filters",
  "open-warehouse-view",
  "apply-batch-warning-config",
  "run-batch-warehouse-action",
  "run-check",
  "open-issue",
  "run-warnings",
  "submit-warning-config",
  "reset-warning-filters",
  "warning-table-change",
  "update:selected-warning-record-ids",
  "update:selected-warning-config-ids",
  "remove-warning-config",
  "remove-selected-warning-configs",
  "mark-warning-handled",
  "mark-selected-warning-handled",
  "remove-warning-record",
  "remove-selected-warning-records",
]);

const viewMeta = computed(() => ({
  overview: {
    title: "库房总览",
    description: "围绕库房状态、月结进度和预警情况进行统一查看与批量处理。",
  },
  monthly: {
    title: "月结管理",
    description: "执行预月结、正式月结、反月结和暂封类操作，并保留完整记录。",
  },
  audit: {
    title: "一键核查",
    description: "按库房和月份执行核查，聚合异常业务和处理建议。",
  },
  alerts: {
    title: "库存预警",
    description: "维护预警配置、查看预警记录，并持续跟踪处理结果。",
  },
}[props.currentView] || {
  title: "库房管理",
  description: "查看库房相关配置与处理结果。",
}));

const pendingWarnings = computed(() =>
  (props.warningRecords || []).filter((item) => item.status !== "handled").length
);
const availableMonthlyActionOptions = computed(() =>
  (props.monthlyActionOptions || []).map((item) =>
    item.value === "reverse" && !props.canReverseMonthlyAction
      ? { ...item, disabled: true }
      : item
  )
);
const warningConfigRowSelection = computed(() => ({
  selectedRowKeys: props.selectedWarningConfigIds || [],
  onChange: (keys) => emit("update:selected-warning-config-ids", keys),
}));

const reportPreviewVisible = ref(false);
const selectedMonthlyRecord = ref(null);

function warningTagColor(type) {
  if (type === "low") return "red";
  if (type === "high") return "gold";
  return "blue";
}

function formatIssue(issue) {
  if (!issue) return "-";
  return `${issue.moduleKey || "-"} / ${issue.orderNo || "-"} / ${issue.status || "-"}`;
}

function exportCheckReport() {
  downloadCsv(
    `warehouse-check-report-${props.auditForm.month || "latest"}.csv`,
    ["核查时间", "库房", "结果", "异常数", "处理建议", "异常明细"],
    buildCheckReportRows()
  );
}

function printCheckReport() {
  printTableReport(
    "库房核查报告",
    ["核查时间", "库房", "结果", "异常数", "处理建议", "异常明细"],
    buildCheckReportRows()
  );
}

function toggleWarningRecordSelection(id, checked) {
  const current = new Set(props.selectedWarningRecordIds || []);
  if (checked) {
    current.add(id);
  } else {
    current.delete(id);
  }
  emit("update:selected-warning-record-ids", Array.from(current));
}

function buildCheckIssueText(report) {
  const issues = Array.isArray(report?.issues) ? report.issues : [];
  if (!issues.length) return "未发现异常";
  return issues.map((issue) => formatIssue(issue)).join("；");
}

function escapeCsvValue(value) {
  const normalized = String(value ?? "").replace(/"/g, "\"\"");
  return `"${normalized}"`;
}

function buildCheckReportRows() {
  return (props.checkReports || []).map((item) => [
    formatDateTime(item.checkTime),
    item.warehouseCode || "全部库房",
    item.result === "abnormal" ? "异常待处理" : "核查通过",
    item.issues?.length || 0,
    item.suggestion || "无处理建议",
    buildCheckIssueText(item),
  ]);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function downloadCsv(fileName, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvValue(cell)).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function printTableReport(title, headers, rows) {
  const tableHeader = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const tableRows = rows.length
    ? rows
      .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
      .join("")
    : `<tr><td colspan="${headers.length}" style="text-align:center">暂无数据</td></tr>`;
  const printWindow = window.open("", "_blank", "width=1024,height=768");
  if (!printWindow) return;
  printWindow.document.write(`
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: "Microsoft YaHei", sans-serif; padding: 24px; color: #1f2937; }
          h1 { margin: 0 0 16px; font-size: 20px; }
          p { margin: 0 0 16px; color: #6b7280; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #d9d9d9; padding: 8px; vertical-align: top; text-align: left; }
          th { background: #f5f5f5; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <p>生成时间：${escapeHtml(formatDateTime(new Date()))}</p>
        <table>
          <thead><tr>${tableHeader}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function buildMonthlyReportRows() {
  return (props.monthlyRecords || []).map((item) => [
    item.month || "-",
    item.warehouseCode || "-",
    props.modeLabel(item.action),
    item.actor || "-",
    formatDateTime(item.operateTime),
    props.statusLabel(item.status),
    item.reportUrl || "-",
    item.remark || "-",
  ]);
}

function exportMonthlyReport() {
  downloadCsv(
    `warehouse-monthly-report-${props.monthlyForm.month || "latest"}.csv`,
    ["月份", "库房", "操作类型", "操作人", "操作时间", "状态", "报表文件", "操作说明"],
    buildMonthlyReportRows()
  );
}

function printMonthlyReport() {
  printTableReport(
    "库房月结记录",
    ["月份", "库房", "操作类型", "操作人", "操作时间", "状态", "报表文件", "操作说明"],
    buildMonthlyReportRows()
  );
}

function buildWarningReportRows() {
  return (props.warningRecords || []).map((item) => [
    item.materialCode || "-",
    props.warningTypeLabel(item.warningType),
    item.currentQty ?? "-",
    item.warehouseCode || "-",
    item.status === "handled" ? "已处理" : "待处理",
    formatDateTime(item.warningTime),
    item.remark || "-",
  ]);
}

function exportWarningReport() {
  downloadCsv(
    `warehouse-warning-report-${props.warningFilters.warehouseCode || "all"}.csv`,
    ["物资编码", "预警类型", "当前库存", "库房", "状态", "预警时间", "处理备注"],
    buildWarningReportRows()
  );
}

function printWarningReport() {
  printTableReport(
    "库存预警报告",
    ["物资编码", "预警类型", "当前库存", "库房", "状态", "预警时间", "处理备注"],
    buildWarningReportRows()
  );
}

function openMonthlyReport(record) {
  selectedMonthlyRecord.value = record;
  reportPreviewVisible.value = true;
}

function closeMonthlyReport() {
  reportPreviewVisible.value = false;
  selectedMonthlyRecord.value = null;
}

function handleReportPreviewChange(open) {
  if (!open) {
    closeMonthlyReport();
  }
}
</script>

<style scoped>
.datetime-cell {
  white-space: nowrap;
}
</style>
