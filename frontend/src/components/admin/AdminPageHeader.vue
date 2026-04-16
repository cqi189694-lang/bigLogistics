<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar">
      <div>
        <h2 class="page-title">系统管理工作台</h2>
        <p class="page-description">
          围绕用户管理、组织管理、角色定义与权限分配开展系统基础配置。
        </p>
      </div>
      <a-space wrap>
        <a-button @click="$emit('refresh')">刷新全部</a-button>
        <a-button v-if="showLogButton" @click="$emit('open-logs')">{{ logLabel }}</a-button>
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
  showLogButton: {
    type: Boolean,
    default: false,
  },
  logLabel: {
    type: String,
    default: "操作日志",
  },
});

defineEmits(["refresh", "create-current", "open-logs"]);
</script>
