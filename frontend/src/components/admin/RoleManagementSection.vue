<template>
  <div>
    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="关键字">
              <a-input v-model:value="filters.keyword" placeholder="角色名称 / 描述" allow-clear />
            </a-form-item>
          </a-col>
        </a-row>
        <a-space wrap>
          <a-button type="primary" @click="$emit('query')">查询</a-button>
          <a-button v-if="canCreate" @click="$emit('create')">新增角色</a-button>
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
          <template v-if="column.key === 'permissionNames'">
            {{ record.permissionNames?.join("、") || "-" }}
          </template>
          <template v-else-if="column.key === 'actions'">
            <a-space wrap>
              <a-button v-if="canEdit" type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
              <a-button
                v-if="canConfigurePermissions"
                type="link"
                size="small"
                @click="$emit('configure-permissions', record)"
              >
                配置权限
              </a-button>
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
defineProps({
  filters: { type: Object, required: true },
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canConfigurePermissions: { type: Boolean, default: false },
  canRemove: { type: Boolean, default: false },
});

defineEmits(["query", "create", "table-change", "edit", "configure-permissions", "remove"]);
</script>
