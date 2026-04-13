<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar" style="margin-bottom: 16px">
      <div>
        <h3 class="page-title" style="font-size: 18px">管理操作日志</h3>
        <p class="page-description">记录用户、组织、角色和权限相关的关键操作。</p>
      </div>
      <a-button @click="$emit('refresh')">刷新日志</a-button>
    </div>

    <a-table
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :pagination="pagination"
      :loading="loading"
      @change="$emit('table-change', $event)"
    />
  </a-card>
</template>

<script setup>
defineProps({
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
});

defineEmits(["refresh", "table-change"]);
</script>
