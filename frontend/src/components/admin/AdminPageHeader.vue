<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar">
      <div>
        <h2 class="page-title">{{ title }}</h2>
      </div>
      <a-space wrap>
        <a-button @click="$emit('refresh')">刷新全部</a-button>
        <a-button v-if="showLogButton" @click="$emit('open-logs')">{{ logLabel }}</a-button>
        <a-button v-if="showCreateButton" type="primary" @click="$emit('create-current')">
          {{ createLabel }}
        </a-button>
      </a-space>
    </div>
  </a-card>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: "系统管理工作台",
  },
  description: {
    type: String,
    default: "围绕用户管理、组织管理、角色定义与权限分配开展系统基础配置。",
  },
  createLabel: {
    type: String,
    default: "新增记录",
  },
  showCreateButton: {
    type: Boolean,
    default: true,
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
