<template>
  <div>
    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="关键字">
              <a-input
                v-model:value="filters.keyword"
                placeholder="用户名 / 姓名 / 手机 / 邮箱 / 组织"
                allow-clear
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="所属组织">
              <a-select
                v-model:value="filters.orgId"
                placeholder="全部组织"
                allow-clear
                :options="organizationOptions"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="状态">
              <a-select
                v-model:value="filters.status"
                placeholder="全部状态"
                allow-clear
                :options="statusOptions"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <div class="table-toolbar">
          <a-button type="primary" @click="$emit('query')">查询</a-button>
          <a-button @click="$emit('reset')">重置</a-button>
          <a-button v-if="canCreate" @click="$emit('create')">新增用户</a-button>
        </div>
      </a-form>
    </a-card>

    <a-card :bordered="false" class="page-card">
      <a-table
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :pagination="pagination"
        :loading="loading"
        :row-selection="rowSelection"
        @change="$emit('table-change', $event)"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'green' : 'red'" class="status-tag">
              {{ record.status === 1 ? "启用" : "禁用" }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'createTime' || column.key === 'updateTime'">
            <span class="datetime-cell">{{ formatDateTime(record[column.dataIndex]) }}</span>
          </template>
          <template v-else-if="column.key === 'forceChangePassword'">
            {{ record.forceChangePassword === 1 ? "是" : "否" }}
          </template>
          <template v-else-if="column.key === 'roles'">
            {{ record.roleNames?.join("、") || "-" }}
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space wrap>
              <a-button v-if="canEdit" type="link" size="small" @click="$emit('edit', record)">
                编辑
              </a-button>
              <a-button v-if="canToggleStatus" type="link" size="small" @click="$emit('toggle-status', record)">
                {{ record.status === 1 ? "禁用" : "启用" }}
              </a-button>
              <a-button v-if="canResetPassword" type="link" size="small" @click="$emit('reset-password', record.id)">
                重置密码
              </a-button>
              <a-button v-if="canDelete" danger type="link" size="small" @click="$emit('remove', record.id)">
                删除
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>

      <div
        v-if="canBatchEnable || canBatchDisable || canBatchResetPassword"
        class="table-toolbar user-batch-toolbar"
      >
        <span>已选 {{ selectedCount }} 条</span>
        <a-button v-if="canBatchEnable" :disabled="selectedCount === 0" @click="$emit('batch-enable')">
          批量启用
        </a-button>
        <a-button v-if="canBatchDisable" :disabled="selectedCount === 0" @click="$emit('batch-disable')">
          批量禁用
        </a-button>
        <a-button
          v-if="canBatchResetPassword"
          :disabled="selectedCount === 0"
          @click="$emit('batch-reset-password')"
        >
          批量重置密码
        </a-button>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { formatDateTime } from "../../utils/date";

defineProps({
  filters: { type: Object, required: true },
  organizationOptions: { type: Array, default: () => [] },
  statusOptions: { type: Array, default: () => [] },
  selectedCount: { type: Number, default: 0 },
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  rowSelection: { type: Object, default: () => ({}) },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canToggleStatus: { type: Boolean, default: false },
  canResetPassword: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  canBatchEnable: { type: Boolean, default: false },
  canBatchDisable: { type: Boolean, default: false },
  canBatchResetPassword: { type: Boolean, default: false },
});

defineEmits([
  "query",
  "reset",
  "create",
  "batch-enable",
  "batch-disable",
  "batch-reset-password",
  "table-change",
  "edit",
  "toggle-status",
  "reset-password",
  "remove",
]);
</script>

<style scoped>
.datetime-cell {
  white-space: nowrap;
}

.user-batch-toolbar {
  margin-top: 16px;
  justify-content: flex-start;
}
</style>
