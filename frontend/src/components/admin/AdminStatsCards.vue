<template>
  <div class="metric-cards">
    <a-card v-for="item in items" :key="item.label" class="metric-card" :bordered="false">
      <div class="metric-label">{{ item.label }}</div>
      <div class="metric-value">{{ item.value }}</div>
      <div class="page-description">{{ item.note }}</div>
    </a-card>
  </div>
</template>

<script setup>
defineProps({
  items: {
    type: Array,
    default: () => [],
  },
});
</script>
