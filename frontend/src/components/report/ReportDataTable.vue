<template>
  <a-card :bordered="false" class="page-card">
    <a-table
      row-key="__rowKey"
      :columns="columns"
      :data-source="dataSource"
      :pagination="pagination"
      :loading="loading"
      @change="$emit('change', $event)"
    />
  </a-card>
</template>

<script setup>
defineProps({
  columns: {
    type: Array,
    default: () => [],
  },
  dataSource: {
    type: Array,
    default: () => [],
  },
  pagination: {
    type: Object,
    default: () => ({}),
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["change"]);
</script>
