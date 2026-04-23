<template>
  <a-card :bordered="false" class="page-card query-card">
    <div class="page-toolbar" style="margin-bottom: 8px">
      <div>
        <h2 class="page-title">报表中心</h2>
      </div>
      <a-space wrap>
        <a-button @click="$emit('export')">导出</a-button>
        <a-button @click="$emit('print')">打印</a-button>
        <a-button @click="$emit('openDesigner')">模板设计</a-button>
        <a-button @click="$emit('manageTemplates')">模板管理</a-button>
      </a-space>
    </div>

    <a-row :gutter="[16, 12]" style="margin-bottom: 12px">
      <a-col :xs="24" :xl="6">
        <div class="page-description" style="margin-bottom: 8px">报表分类</div>
        <a-dropdown v-if="groupOptions.length > 1" trigger="click">
          <a-button style="width: 100%; display: flex; align-items: center; justify-content: space-between">
            <span>{{ resolvedGroupLabel }}</span>
            <DownOutlined />
          </a-button>
          <template #overlay>
            <a-menu @click="handleGroupMenuClick">
              <a-menu-item v-for="item in groupOptions" :key="item.value">
                {{ item.label }}
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
        <a-button
          v-else
          style="width: 100%; display: flex; align-items: center; justify-content: space-between"
        >
          <span>{{ resolvedGroupLabel }}</span>
          <DownOutlined />
        </a-button>
      </a-col>
      <a-col :xs="24" :xl="18">
        <div class="page-description" style="margin-bottom: 8px">报表类型</div>
        <a-select
          :value="form.reportType"
          :options="reportOptions"
          placeholder="请选择报表"
          style="width: 100%"
          @update:value="handleReportTypeChange"
        />
      </a-col>
    </a-row>

    <div class="table-toolbar" style="margin-bottom: 12px">
      <a-space wrap>
        <span class="page-description">快捷时间</span>
        <a-radio-group :value="rangePreset" button-style="solid" @change="handleRangePresetChange">
          <a-radio-button value="last-30-days">近30天</a-radio-button>
          <a-radio-button value="today">今日</a-radio-button>
          <a-radio-button value="yesterday">昨日</a-radio-button>
          <a-radio-button value="this-week">本周</a-radio-button>
          <a-radio-button value="last-month">上月</a-radio-button>
          <a-radio-button value="custom">自定义</a-radio-button>
        </a-radio-group>
      </a-space>
    </div>

    <a-form layout="vertical">
      <a-row :gutter="16">
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="开始时间">
            <a-date-picker
              v-model:value="dateRange.start"
              value-format="YYYY-MM-DD"
              style="width: 100%"
              @change="$emit('markRangeCustom')"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="结束时间">
            <a-date-picker
              v-model:value="dateRange.end"
              value-format="YYYY-MM-DD"
              style="width: 100%"
              @change="$emit('markRangeCustom')"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="库房">
            <a-select
              v-model:value="form.warehouse"
              mode="tags"
              allow-clear
              show-search
              :max-tag-count="2"
              :options="warehouseOptions"
              placeholder="可按编码或名称搜索，最多 10 个"
              :filter-option="filterOptions"
              @change="(values) => limitSelection('warehouse', values)"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="物资">
            <a-select
              v-model:value="form.material"
              mode="tags"
              allow-clear
              show-search
              :max-tag-count="2"
              :options="materialOptions"
              placeholder="可按编码或名称搜索，最多 10 个"
              :filter-option="filterOptions"
              @change="(values) => limitSelection('material', values)"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="用户编号">
            <a-input v-model:value="form.userId" placeholder="请输入用户编号" allow-clear />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="单据状态">
            <a-select v-model:value="form.documentStatus" allow-clear :options="documentStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="发票类型">
            <a-select v-model:value="form.invoiceType" allow-clear :options="invoiceTypeOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="暂估状态">
            <a-select v-model:value="form.temporaryStatus" allow-clear :options="temporaryStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="单据状态">
            <a-select v-model:value="form.inventoryStatus" allow-clear :options="inventoryStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="物资类别">
            <a-select v-model:value="form.materialCategory" allow-clear :options="materialCategoryOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="出入库类型">
            <a-select v-model:value="form.stockMovementType" allow-clear :options="stockMovementOptions" />
          </a-form-item>
        </a-col>
      </a-row>

      <div class="table-toolbar">
        <a-button type="primary" @click="$emit('query')">查询</a-button>
        <a-button @click="$emit('reset')">重置</a-button>
      </div>
    </a-form>
  </a-card>
</template>

<script setup>
import { computed } from "vue";
import { DownOutlined } from "@ant-design/icons-vue";

const props = defineProps({
  form: {
    type: Object,
    required: true,
  },
  dateRange: {
    type: Object,
    required: true,
  },
  rangePreset: {
    type: String,
    default: "last-30-days",
  },
  currentReportLabel: {
    type: String,
    default: "",
  },
  currentGroup: {
    type: String,
    default: "",
  },
  currentGroupLabel: {
    type: String,
    default: "",
  },
  groupOptions: {
    type: Array,
    default: () => [],
  },
  reportOptions: {
    type: Array,
    default: () => [],
  },
  documentStatusOptions: {
    type: Array,
    default: () => [],
  },
  inventoryStatusOptions: {
    type: Array,
    default: () => [],
  },
  invoiceTypeOptions: {
    type: Array,
    default: () => [],
  },
  temporaryStatusOptions: {
    type: Array,
    default: () => [],
  },
  materialCategoryOptions: {
    type: Array,
    default: () => [],
  },
  stockMovementOptions: {
    type: Array,
    default: () => [],
  },
  warehouseOptions: {
    type: Array,
    default: () => [],
  },
  materialOptions: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits([
  "query",
  "reset",
  "openDesigner",
  "manageTemplates",
  "export",
  "print",
  "applyRangePreset",
  "markRangeCustom",
  "select-group",
  "select-report-type",
]);

const resolvedGroupLabel = computed(
  () => props.currentGroupLabel || props.groupOptions[0]?.label || "报表分类"
);

function handleRangePresetChange(event) {
  const preset = event?.target?.value || "last-30-days";
  emit(preset === "custom" ? "markRangeCustom" : "applyRangePreset", preset);
}

function handleGroupMenuClick({ key }) {
  emit("select-group", key);
}

function handleReportTypeChange(value) {
  if (!value) return;
  emit("select-report-type", value);
}

function filterOptions(input, option) {
  const keyword = String(input || "").trim().toLowerCase();
  if (!keyword) return true;
  return String(option?.searchText || option?.label || "")
    .toLowerCase()
    .includes(keyword);
}

function limitSelection(field, values = []) {
  const normalized = Array.isArray(values) ? values.slice(0, 10) : [];
  props.form[field] = normalized;
}
</script>
