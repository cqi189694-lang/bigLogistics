<template>
  <div>
    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="关键字">
              <a-input v-model:value="filters.keyword" placeholder="权限名称 / 编码" allow-clear />
            </a-form-item>
          </a-col>
        </a-row>
        <a-space wrap>
          <a-button type="primary" @click="$emit('query')">查询</a-button>
          <a-button v-if="canCreate" @click="$emit('create')">新增权限</a-button>
        </a-space>
      </a-form>
    </a-card>

    <a-card :bordered="false" class="page-card">
      <a-table
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :pagination="pagination"
        :loading="loading"
        @change="$emit('table-change', $event)"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'permType'">
            <a-tag :color="record.permType === 1 ? 'blue' : 'purple'">
              {{ record.permType === 1 ? "功能权限" : "数据权限" }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'parentName'">
            {{ parentName(record.parentId) }}
          </template>
          <template v-else-if="column.key === 'updateTime' || column.key === 'createTime'">
            <span class="datetime-cell">{{ formatDateTime(record[column.dataIndex]) }}</span>
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space wrap>
              <a-button v-if="canEdit" type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
              <a-button v-if="canRemove" danger type="link" size="small" @click="$emit('remove', record.id)">
                删除
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup>
import { formatDateTime } from "../../utils/date";

defineProps({
  filters: { type: Object, required: true },
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  parentName: { type: Function, required: true },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canRemove: { type: Boolean, default: false },
});

defineEmits(["query", "create", "table-change", "edit", "remove"]);
</script>

<style scoped>
.datetime-cell {
  white-space: nowrap;
}
</style>
