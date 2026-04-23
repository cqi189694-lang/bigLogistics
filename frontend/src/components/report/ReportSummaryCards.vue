<template>
  <div class="metric-cards">
    <a-card :bordered="false" class="metric-card">
      <div class="metric-label">当前报表</div>
      <div class="metric-value">{{ activeReportLabel }}</div>
      <div class="page-description">按报表分类自动切换查询条件</div>
    </a-card>
    <a-card :bordered="false" class="metric-card">
      <div class="metric-label">数据行数</div>
      <div class="metric-value">{{ summary.totalRows ?? 0 }}</div>
      <div class="page-description">默认支持分页与排序</div>
    </a-card>
    <a-card :bordered="false" class="metric-card">
      <div class="metric-label">生成时间</div>
      <div class="metric-value">{{ formatDateTime(summary.generatedAt) }}</div>
      <div class="page-description">查询后同步回填统计信息</div>
    </a-card>
    <a-card :bordered="false" class="metric-card">
      <div class="metric-label">模板选择</div>
      <div class="metric-value">{{ templateLabel }}</div>
      <div class="page-description">支持默认模板与自定义模板</div>
    </a-card>
  </div>
</template>

<script setup>
import { formatDateTime } from "../../utils/date";

defineProps({
  activeReportLabel: {
    type: String,
    default: "",
  },
  summary: {
    type: Object,
    default: () => ({}),
  },
  templateLabel: {
    type: String,
    default: "系统默认",
  },
});
</script>
