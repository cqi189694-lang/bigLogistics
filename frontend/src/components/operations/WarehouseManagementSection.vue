<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar" style="margin-bottom: 12px">
      <div>
        <h3 class="page-title" style="font-size: 18px">{{ viewMeta.title }}</h3>
        <p class="page-description">{{ viewMeta.description }}</p>
      </div>
    </div>

    <template v-if="currentView === 'overview'">
      <div class="metric-cards metric-cards--embedded" style="margin-bottom: 16px">
        <a-card :bordered="false" class="metric-card">
          <div class="metric-label">库房数量</div>
          <div class="metric-value">{{ warehouseOptions.length }}</div>
          <div class="page-description">当前可参与月结和预警管理的库房</div>
        </a-card>
        <a-card :bordered="false" class="metric-card">
          <div class="metric-label">月结记录</div>
          <div class="metric-value">{{ monthlyRecords.length }}</div>
          <div class="page-description">用于追踪预月结、正式月结与反月结</div>
        </a-card>
        <a-card :bordered="false" class="metric-card">
          <div class="metric-label">异常核查</div>
          <div class="metric-value">{{ totalIssues }}</div>
          <div class="page-description">汇总一键核查发现的异常项数量</div>
        </a-card>
        <a-card :bordered="false" class="metric-card">
          <div class="metric-label">预警待处理</div>
          <div class="metric-value">{{ pendingWarnings }}</div>
          <div class="page-description">库存不足、超额等待处理提醒</div>
        </a-card>
      </div>

      <a-row :gutter="16">
        <a-col :xs="24" :xl="8">
          <a-card size="small" title="月结状态概览" :bordered="false">
            <a-list :data-source="monthlyRecords.slice(0, 6)" size="small">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="`${item.warehouseCode} / ${item.month}`"
                    :description="`${modeLabel(item.action)} / ${item.operateTime || '-'}`"
                  />
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
        <a-col :xs="24" :xl="8">
          <a-card size="small" title="核查异常摘要" :bordered="false">
            <a-list :data-source="checkReports.slice(0, 5)" item-layout="vertical">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="item.result || '核查完成'"
                    :description="`${item.checkTime || '-'} / 异常 ${item.issues?.length || 0} 条`"
                  />
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
        <a-col :xs="24" :xl="8">
          <a-card size="small" title="预警待办" :bordered="false">
            <a-list :data-source="warningRecords.slice(0, 6)" size="small">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="`${item.materialCode} / ${item.warningType}`"
                    :description="`${item.warehouseCode || '-'} / ${item.status || 'pending'}`"
                  />
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else-if="currentView === 'monthly'">
      <a-row :gutter="16">
        <a-col :xs="24" :xl="10">
          <a-card size="small" title="月结操作区" :bordered="false">
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :span="12">
                  <a-form-item label="库房">
                    <a-select v-model:value="monthlyForm.warehouseCode" :options="warehouseOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="monthlyForm.action" :options="monthlyActionOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="月份">
                    <a-date-picker v-model:value="monthlyForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作说明">
                    <a-input v-model:value="monthlyForm.remark" />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('submit-monthly')">执行操作</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="14">
          <a-card size="small" title="月结记录列表" :bordered="false">
            <a-table row-key="id" size="small" :pagination="false" :data-source="monthlyRecords" :columns="monthlyColumns">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'">{{ modeLabel(record.action) }}</template>
                <template v-else-if="column.key === 'status'">
                  <a-tag :color="record.status === 'success' ? 'green' : 'blue'">{{ record.status || "已执行" }}</a-tag>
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
                <a-select v-model:value="monthlyForm.warehouseCode" :options="warehouseOptions" />
              </a-form-item>
              <a-form-item label="核查月份">
                <a-date-picker v-model:value="monthlyForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
              </a-form-item>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('run-check')">重新核查</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>
        <a-col :xs="24" :xl="16">
          <a-card size="small" title="核查结果区" :bordered="false">
            <a-list :data-source="checkReports" item-layout="vertical">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta :title="item.result || '核查完成'" :description="`${item.checkTime || '-'} / 异常 ${item.issues?.length || 0} 条`" />
                  <div class="warehouse-issue-list">
                    <a-tag v-for="issue in item.issues || []" :key="issue" color="orange">{{ issue }}</a-tag>
                    <span v-if="!(item.issues || []).length" class="page-description">未发现异常业务</span>
                  </div>
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else>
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
                  <a-form-item label="最低库容">
                    <a-input-number v-model:value="warningForm.minQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="最高库容">
                    <a-input-number v-model:value="warningForm.maxQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" @click="$emit('submit-warning-config')">保存配置</a-button>
                <a-button @click="$emit('run-warnings')">预警扫描</a-button>
              </div>
            </a-form>

            <a-table
              style="margin-top: 12px"
              row-key="id"
              size="small"
              :columns="warningConfigColumns"
              :data-source="pagedWarningConfigs"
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
          <a-card size="small" title="预警列表" :bordered="false">
            <a-list :data-source="warningRecords" size="small">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="`${item.materialCode} / ${item.warningType}`"
                    :description="`${item.currentQty ?? item.currentStock ?? '-'} / ${item.warehouseCode || '-'}`"
                  />
                  <template #actions>
                    <a-tag :color="warningTagColor(item.warningType)">{{ item.warningType }}</a-tag>
                    <a-tag :color="item.status === 'handled' ? 'green' : 'orange'">{{ item.status || "pending" }}</a-tag>
                    <a-button v-if="item.status !== 'handled'" type="link" size="small" @click="$emit('mark-warning-handled', item.id)">
                      标记已处理
                    </a-button>
                  </template>
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </template>
  </a-card>
</template>

<script setup>
import { computed } from "vue";

const monthlyColumns = [
  { title: "月份", dataIndex: "month", key: "month", width: 100 },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode", width: 100 },
  { title: "操作类型", key: "action", width: 110 },
  { title: "操作时间", dataIndex: "operateTime", key: "operateTime", width: 180 },
  { title: "状态", key: "status", width: 90 },
];

const props = defineProps({
  currentView: { type: String, default: "overview" },
  monthlyForm: { type: Object, required: true },
  warningForm: { type: Object, required: true },
  warehouseOptions: { type: Array, default: () => [] },
  materialOptions: { type: Array, default: () => [] },
  monthlyActionOptions: { type: Array, default: () => [] },
  warningConfigColumns: { type: Array, default: () => [] },
  pagedWarningConfigs: { type: Array, default: () => [] },
  warningConfigPagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  monthlyRecords: { type: Array, default: () => [] },
  warningRecords: { type: Array, default: () => [] },
  checkReports: { type: Array, default: () => [] },
  modeLabel: { type: Function, required: true },
});

const viewMeta = computed(() => ({
  overview: {
    title: "库房总览",
    description: "聚合展示月结状态、核查结果和库存预警，作为库房管理入口页。",
  },
  monthly: {
    title: "月结管理",
    description: "专注处理预月结、正式月结、反月结与月结记录查询。",
  },
  audit: {
    title: "一键核查",
    description: "专注执行库房核查、查看异常结果并联动后续处理。",
  },
  alerts: {
    title: "库存预警",
    description: "专注维护预警配置、查看预警记录和标记处理结果。",
  },
}[props.currentView] || {
  title: "库房管理",
  description: "查看库房相关配置与处理结果。",
}));

const totalIssues = computed(() =>
  (props.checkReports || []).reduce((sum, item) => sum + Number(item.issues?.length || 0), 0)
);
const pendingWarnings = computed(() =>
  (props.warningRecords || []).filter((item) => item.status !== "handled").length
);

defineEmits([
  "submit-monthly",
  "run-check",
  "run-warnings",
  "submit-warning-config",
  "warning-table-change",
  "remove-warning-config",
  "mark-warning-handled",
]);

function warningTagColor(type) {
  if (String(type).includes("不足")) return "red";
  if (String(type).includes("超额")) return "gold";
  return "blue";
}
</script>
