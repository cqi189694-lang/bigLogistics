<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar">
      <div>
        <h2 class="page-title">系统管理工作台</h2>
        <p class="page-description">
          用户管理、组织树、角色维护、权限分配和日志追踪。
        </p>
      </div>
      <a-space wrap>
        <a-button @click="$emit('refresh')">刷新全部</a-button>
        <a-button type="primary" @click="$emit('create-current')">{{ createLabel }}</a-button>
      </a-space>
    </div>
  </a-card>
</template>

<script setup>
defineProps({
  createLabel: {
    type: String,
    default: "新增记录",
  },
});

defineEmits(["refresh", "create-current"]);
</script>
