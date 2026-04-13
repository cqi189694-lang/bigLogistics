<template>
  <a-card :bordered="false" class="page-card" title="操作结果">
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
    items: [{ label: "结果内容", value: props.content }],
  };
});
</script>
