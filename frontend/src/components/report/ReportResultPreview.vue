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

      <a-row v-if="normalizedResult.metrics.length" :gutter="[12, 12]" style="margin-bottom: 12px">
        <a-col v-for="item in normalizedResult.metrics" :key="item.label" :xs="24" :md="12">
          <div class="dashboard-note-card">
            <strong>{{ item.value }}</strong>
            <p>{{ item.label }}</p>
          </div>
        </a-col>
      </a-row>

      <div v-if="normalizedResult.preview" class="print-preview">
        <div class="print-preview__toolbar">
          <a-tag color="blue">{{ normalizedResult.preview.paperSize }}</a-tag>
          <a-tag>{{ normalizedResult.preview.orientation === "landscape" ? "横向" : "纵向" }}</a-tag>
          <a-tag>{{ marginLabel(normalizedResult.preview.margin) }}</a-tag>
        </div>

        <div class="print-preview__sheet-wrap">
          <div :class="['print-preview__sheet', normalizedResult.preview.orientation === 'landscape' ? 'is-landscape' : 'is-portrait']">
            <div :class="['print-preview__page', `margin-${normalizedResult.preview.margin || 'normal'}`]">
              <div class="print-preview__header">
                <div>
                  <h4 class="print-preview__title">{{ normalizedResult.preview.title }}</h4>
                  <p class="print-preview__subtitle">{{ normalizedResult.preview.subtitle }}</p>
                </div>
                <div class="print-preview__meta">
                  <span>{{ normalizedResult.preview.templateName }}</span>
                  <span>{{ normalizedResult.preview.generatedAt }}</span>
                </div>
              </div>

              <div v-if="normalizedResult.preview.fields?.length" class="print-preview__info">
                <div v-for="item in normalizedResult.preview.fields" :key="item.label">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value || "-" }}</strong>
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

      <a-list
        v-if="normalizedResult.items.length"
        :data-source="normalizedResult.items"
        size="small"
        bordered
      >
        <template #renderItem="{ item }">
          <a-list-item>
            <a-list-item-meta :title="item.label" :description="item.value" />
          </a-list-item>
        </template>
      </a-list>
    </template>

    <div v-else class="page-description">暂无操作结果</div>
  </a-card>
</template>

<script setup>
import { computed } from "vue";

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
</script>
