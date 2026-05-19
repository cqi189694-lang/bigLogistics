<template>
  <a-card :bordered="false" class="page-card query-card report-filter-card">
    <div class="report-filter-card__header">
      <div>
        <h2 class="page-title">报表中心</h2>
      </div>
    </div>

    <a-form class="report-filter-form" layout="vertical">
      <a-row class="report-filter-core" :gutter="[16, 12]" align="bottom">
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item label="报表类型">
            <a-select
              :value="form.reportType"
              :options="reportOptions"
              placeholder="请选择报表"
              @update:value="handleReportTypeChange"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item label="时间范围">
            <a-range-picker
              v-model:value="dateRangeValue"
              value-format="YYYY-MM-DD"
              :presets="rangePresetOptions"
              :placeholder="['开始日期', '结束日期']"
              style="width: 100%"
              @change="handleDateRangeChange"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :xl="8" class="report-filter-core-actions">
          <a-space class="report-filter-actions__buttons" wrap>
            <a-button @click="$emit('reset')">重置</a-button>
            <a-button type="primary" @click="$emit('query')">查询</a-button>
          </a-space>
        </a-col>
      </a-row>

      <div v-show="advancedOpen" class="report-filter-advanced">
        <a-row :gutter="[16, 12]">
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
          <a-col v-if="supportsMaterialCategory" :xs="24" :md="12" :xl="6">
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
      </div>

      <div class="report-filter-actions">
        <a-button type="link" class="report-filter-toggle" @click="advancedOpen = !advancedOpen">
          {{ advancedToggleText }}
          <UpOutlined v-if="advancedOpen" />
          <DownOutlined v-else />
        </a-button>
      </div>
    </a-form>
  </a-card>
</template>

<script setup>
import { computed, ref } from "vue";
import { DownOutlined, UpOutlined } from "@ant-design/icons-vue";
import dayjs from "dayjs";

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
  currentGroup: {
    type: String,
    default: "",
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
  "applyRangePreset",
  "markRangeCustom",
  "select-report-type",
]);

const advancedOpen = ref(false);

const rangePresetDefinitions = [
  { label: "近30天", value: "last-30-days" },
  { label: "今日", value: "today" },
  { label: "昨日", value: "yesterday" },
  { label: "本周", value: "this-week" },
  { label: "上月", value: "last-month" },
];

const dateRangeValue = computed({
  get() {
    return props.dateRange.start && props.dateRange.end
      ? [props.dateRange.start, props.dateRange.end]
      : [];
  },
  set(values) {
    const nextValues = Array.isArray(values) ? values : [];
    props.dateRange.start = nextValues[0] || "";
    props.dateRange.end = nextValues[1] || "";
  },
});

const rangePresetOptions = computed(() =>
  rangePresetDefinitions.map((item) => ({
    label: item.label,
    value: buildDayjsRangeByPreset(item.value),
  }))
);

const advancedFilterCount = computed(() => {
  const commonCount = [
    props.form.userId,
    ...(Array.isArray(props.form.warehouse) ? props.form.warehouse : []),
    ...(Array.isArray(props.form.material) ? props.form.material : []),
  ].filter(Boolean).length;

  if (props.currentGroup === "inventory") {
    return commonCount + [
      props.form.inventoryStatus,
      props.form.materialCategory,
      props.form.stockMovementType,
    ].filter(Boolean).length;
  }

  return commonCount + [
    props.form.documentStatus,
    props.form.invoiceType,
    props.form.temporaryStatus,
    supportsMaterialCategory.value ? props.form.materialCategory : undefined,
  ].filter(Boolean).length;
});

const supportsMaterialCategory = computed(() =>
  props.currentGroup === "inventory" ||
  ["finance-stockin", "finance-stockout"].includes(props.form.reportType)
);

const advancedToggleText = computed(() => {
  const countText = advancedFilterCount.value ? `（${advancedFilterCount.value}）` : "";
  return advancedOpen.value ? "收起高级搜索" : `展开高级搜索${countText}`;
});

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

function buildDayjsRangeByPreset(preset) {
  const end = dayjs();
  if (preset === "today") {
    return [end, end];
  }
  if (preset === "yesterday") {
    const day = end.subtract(1, "day");
    return [day, day];
  }
  if (preset === "this-week") {
    const start = end.subtract((end.day() || 7) - 1, "day");
    return [start, end];
  }
  if (preset === "last-month") {
    const previousMonth = end.subtract(1, "month");
    return [previousMonth.startOf("month"), previousMonth.endOf("month")];
  }
  return [end.subtract(29, "day"), end];
}

function resolveRangePreset(start, end) {
  const normalizedStart = String(start || "").slice(0, 10);
  const normalizedEnd = String(end || "").slice(0, 10);
  return (
    rangePresetDefinitions.find((item) => {
      const [presetStart, presetEnd] = buildDayjsRangeByPreset(item.value);
      return (
        presetStart.format("YYYY-MM-DD") === normalizedStart &&
        presetEnd.format("YYYY-MM-DD") === normalizedEnd
      );
    })?.value || "custom"
  );
}

function handleDateRangeChange(values) {
  const nextValues = Array.isArray(values) ? values : [];
  dateRangeValue.value = nextValues;
  const [start, end] = nextValues;
  if (start && end) {
    const preset = resolveRangePreset(start, end);
    emit(preset === "custom" ? "markRangeCustom" : "applyRangePreset", preset);
    return;
  }
  emit("markRangeCustom");
}
</script>
