<template>
  <a-card :bordered="false" class="page-card" title="模板列表">
    <div class="table-toolbar" style="margin-bottom: 12px">
      <a-button size="small" @click="$emit('refresh')">刷新模板</a-button>
      <a-button size="small" type="primary" @click="$emit('create')">新增模板</a-button>
      <a-button size="small" :disabled="selectedRowKeys.length === 0" danger @click="$emit('batch-remove')">
        批量删除
      </a-button>
    </div>

    <a-form layout="vertical">
      <a-row :gutter="12">
        <a-col :span="12">
          <a-form-item label="模板名称" style="margin-bottom: 12px">
            <a-input
              :value="filters.keyword"
              allow-clear
              placeholder="输入模板名称"
              @update:value="$emit('update:filters', { ...filters, keyword: $event })"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="模板类型" style="margin-bottom: 12px">
            <a-select
              :value="filters.reportType"
              allow-clear
              placeholder="全部类型"
              :options="reportTypeOptions"
              @update:value="$emit('update:filters', { ...filters, reportType: $event })"
            />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>

    <a-table
      row-key="id"
      size="small"
      :columns="columns"
      :data-source="dataSource"
      :row-selection="rowSelection"
      :pagination="pagination"
      :loading="loading"
      @change="$emit('change', $event)"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'isDefault'">
          <a-tag :color="record.isDefault === 1 ? 'green' : 'default'">
            {{ record.isDefault === 1 ? "默认" : "普通" }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'actions'">
          <a-space direction="vertical" size="small">
            <a-button type="link" size="small" @click="$emit('use', record.id)">使用</a-button>
            <a-button type="link" size="small" @click="$emit('edit', record.id)">设计</a-button>
            <a-button type="link" size="small" @click="$emit('default', record.id)">设为默认</a-button>
            <a-button danger type="link" size="small" @click="$emit('remove', record.id)">
              删除
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>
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
  filters: {
    type: Object,
    default: () => ({ keyword: "", reportType: undefined }),
  },
  reportTypeOptions: {
    type: Array,
    default: () => [],
  },
  rowSelection: {
    type: Object,
    default: () => ({}),
  },
  selectedRowKeys: {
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

defineEmits([
  "change",
  "refresh",
  "create",
  "use",
  "edit",
  "default",
  "remove",
  "batch-remove",
  "update:filters",
]);
</script>
