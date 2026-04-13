<template>
  <div>
    <div class="metric-cards">
      <a-card v-for="item in statCards" :key="item.label" class="metric-card" :bordered="false">
        <div class="metric-label">{{ item.label }}</div>
        <div class="metric-value">{{ item.value }}</div>
        <div class="page-description">{{ item.note }}</div>
      </a-card>
    </div>

    <a-card :bordered="false" class="page-card">
      <div class="page-toolbar">
        <div>
          <h2 class="page-title">业务作业工作台</h2>
          <p class="page-description">
            重组采购、请领、入库、出库、盘点、退货、报损和报溢的统一单据页面。
          </p>
        </div>
        <a-space wrap>
          <a-button @click="$emit('refresh')">刷新全部</a-button>
          <a-button v-if="showCreate" type="primary" @click="$emit('create')">{{ createLabel }}</a-button>
        </a-space>
      </div>
    </a-card>
  </div>
</template>

<script setup>
defineProps({
  statCards: {
    type: Array,
    default: () => [],
  },
  showCreate: {
    type: Boolean,
    default: true,
  },
  createLabel: {
    type: String,
    default: "新增单据",
  },
});

defineEmits(["refresh", "create"]);
</script>
