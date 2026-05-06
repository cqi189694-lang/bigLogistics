<template>
  <a-card :bordered="false" class="page-card result-preview-card" title="操作结果">
    <template v-if="normalizedResult">
      <div class="page-toolbar" style="margin-bottom: 12px">
        <div>
          <h3 class="page-title" style="font-size: 18px">{{ normalizedResult.title }}</h3>
          <p class="page-description">{{ normalizedResult.description }}</p>
        </div>
        <a-tag :color="normalizedResult.status === 'success' ? 'green' : normalizedResult.status === 'warning' ? 'orange' : 'blue'">
          {{ normalizedResult.statusText }}
        </a-tag>
      </div>

      <div v-if="normalizedResult.preview" class="print-preview">
        <div class="print-preview__toolbar">
          <a-tag color="blue">{{ normalizedResult.preview.paperSize }}</a-tag>
          <a-tag>{{ normalizedResult.preview.orientation === "landscape" ? "横向" : "纵向" }}</a-tag>
          <a-tag>{{ marginLabel(normalizedResult.preview.margin) }}</a-tag>
        </div>

        <div class="print-preview__sheet-wrap">
          <div :class="['print-preview__sheet', normalizedResult.preview.orientation === 'landscape' ? 'is-landscape' : 'is-portrait']">
            <div :class="['print-preview__page', `margin-${normalizedResult.preview.margin || 'normal'}`]">
              <div v-if="normalizedResult.preview.watermark" class="print-preview__watermark">
                {{ normalizedResult.preview.watermark }}
              </div>

              <div class="print-preview__header">
                <div>
                  <h4 class="print-preview__title">{{ normalizedResult.preview.title }}</h4>
                  <p class="print-preview__subtitle">{{ normalizedResult.preview.subtitle }}</p>
                </div>
                <div class="print-preview__meta">
                  <span>{{ normalizedResult.preview.templateName }}</span>
                  <span>{{ formatDateTime(normalizedResult.preview.generatedAt) }}</span>
                </div>
              </div>

              <div v-if="normalizedResult.preview.summary" class="print-preview__summary">
                <div>
                  <span>总行数</span>
                  <strong>{{ normalizedResult.preview.summary.totalRows || 0 }}</strong>
                </div>
                <div>
                  <span>生成时间</span>
                  <strong>{{ formatDateTime(normalizedResult.preview.summary.generatedAt || normalizedResult.preview.generatedAt) }}</strong>
                </div>
              </div>

              <div v-if="normalizedResult.preview.fields?.length" class="print-preview__info">
                <div v-for="item in normalizedResult.preview.fields" :key="item.label" :style="fieldStyle(item)">
                  <span>{{ item.label }}</span>
                  <strong>{{ formatLabeledValue(item.label, item.value) }}</strong>
                </div>
              </div>

              <div v-if="normalizedResult.preview.table?.columns?.length" class="print-preview__table">
                <div class="print-preview__table-head" :style="tableGridStyle(normalizedResult.preview.table.columns.length)">
                  <span v-for="column in normalizedResult.preview.table.columns" :key="column">{{ column }}</span>
                </div>
                <div
                  v-for="item in normalizedResult.preview.table.rows || []"
                  :key="item.key"
                  class="print-preview__table-row"
                  :style="tableGridStyle(normalizedResult.preview.table.columns.length)"
                >
                  <span v-for="(cell, index) in item.cells" :key="`${item.key}-${index}`">{{ cell }}</span>
                </div>
                <div v-if="!(normalizedResult.preview.table.rows || []).length" class="print-preview__empty">
                  暂无可预览数据
                </div>
              </div>

              <div class="print-preview__rows">
                <div class="print-preview__rows-head">
                  <span>{{ normalizedResult.preview.primaryLabel || "内容" }}</span>
                  <span>{{ normalizedResult.preview.amountLabel || "摘要" }}</span>
                </div>
                <div
                  v-for="item in normalizedResult.preview.rows || []"
                  :key="item.key"
                  class="print-preview__row"
                >
                  <div>
                    <strong>{{ item.primary }}</strong>
                    <small>{{ item.secondary }}</small>
                  </div>
                  <span>{{ item.amount }}</span>
                </div>
                <div v-if="!(normalizedResult.preview.rows || []).length" class="print-preview__empty">
                  暂无可预览数据
                </div>
              </div>

              <div class="print-preview__footer">
                {{ normalizedResult.preview.footer || "当前为打印预览示意，可继续打印或返回调整模板。" }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <a-row v-if="normalizedResult.metrics.length" :gutter="[12, 12]" style="margin-bottom: 12px">
        <a-col v-for="item in normalizedResult.metrics" :key="item.label" :xs="24" :md="12">
          <div class="dashboard-note-card">
            <strong>{{ item.value }}</strong>
            <p>{{ item.label }}</p>
          </div>
        </a-col>
      </a-row>

      <a-list
        v-if="normalizedResult.items.length"
        :data-source="normalizedResult.items"
        size="small"
        bordered
      >
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta :title="item.label" :description="formatLabeledValue(item.label, item.value)" />
          </a-list-item>
        </template>
      </a-list>
    </template>

    <div v-else class="page-description">暂无操作结果</div>
  </a-card>
</template>

<script setup>
import { computed } from "vue";
import { formatDateTime } from "../../utils/date";

const props = defineProps({
  content: {
    type: [String, Object],
    default: "",
  },
});

const normalizedResult = computed(() => {
  if (!props.content) return null;
  if (typeof props.content === "object") return props.content;
  return {
    title: "操作结果",
    description: "当前返回的是简单文本结果。",
    status: "info",
    statusText: "已返回",
    metrics: [],
    preview: null,
    items: [{ label: "结果内容", value: props.content }],
  };
});

function marginLabel(value) {
  return {
    narrow: "窄边距",
    normal: "标准边距",
    wide: "宽边距",
  }[value] || value || "-";
}

function tableGridStyle(count) {
  return { gridTemplateColumns: `repeat(${Math.max(count || 1, 1)}, minmax(0, 1fr))` };
}

function fieldStyle(item) {
  return {
    color: item.color || undefined,
    fontSize: item.fontSize ? `${item.fontSize}px` : undefined,
    fontWeight: item.bold ? 700 : undefined,
    fontStyle: item.italic ? "italic" : undefined,
    minWidth: item.width ? `${item.width}px` : undefined,
    minHeight: item.height ? `${item.height}px` : undefined,
    textAlign: item.align || undefined,
  };
}

function formatLabeledValue(label, value) {
  if (/(时间|日期)/.test(String(label || ""))) {
    return formatDateTime(value);
  }
  return value === undefined || value === null || value === "" ? "-" : value;
}
</script>
