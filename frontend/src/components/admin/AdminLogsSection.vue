<template>
  <div>
    <a-card v-if="filters" :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="操作人">
              <a-input v-model:value="filters.operateUser" placeholder="请输入操作人" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="操作类型">
              <a-select
                v-model:value="filters.operateType"
                placeholder="全部操作类型"
                allow-clear
                :options="typeOptions"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="24" :xl="8">
            <a-form-item label="操作时间">
              <a-range-picker v-model:value="filters.timeRange" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <div class="table-toolbar">
          <a-button type="primary" @click="$emit('query')">查询</a-button>
          <a-button @click="$emit('reset')">重置</a-button>
        </div>
      </a-form>
    </a-card>

    <a-card :bordered="false" class="page-card">
      <div class="page-toolbar" style="margin-bottom: 16px">
        <div>
          <h3 class="page-title" style="font-size: 18px">系统管理操作日志</h3>
          <p class="page-description">
            记录用户、组织、角色与权限分配相关的关键操作，支持按人、类型与时间追溯。
          </p>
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
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'operateTime' || column.key === 'createTime' || column.key === 'updateTime'">
            <span class="datetime-cell">{{ formatDateTime(record[column.dataIndex]) }}</span>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup>
import { formatDateTime } from "../../utils/date";

defineProps({
  filters: { type: Object, default: null },
  typeOptions: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
});

defineEmits(["refresh", "query", "reset", "table-change"]);
</script>

<style scoped>
.datetime-cell {
  white-space: nowrap;
}
</style>
