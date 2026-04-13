<template>
  <a-row :gutter="16">
    <a-col :xs="24" :xl="7">
      <a-card :bordered="false" class="page-card tree-card" title="组织层级树">
        <a-form layout="vertical">
          <a-form-item label="组织检索">
            <a-input v-model:value="filters.keyword" placeholder="组织名称 / 组织编码" allow-clear />
          </a-form-item>
          <a-space wrap style="margin-bottom: 16px">
            <a-button type="primary" @click="$emit('query')">查询</a-button>
            <a-button @click="$emit('create')">新增组织</a-button>
          </a-space>
        </a-form>

        <a-tree
          :tree-data="treeData"
          :selected-keys="selectedKeys"
          :field-names="{ title: 'title', key: 'key', children: 'children' }"
          default-expand-all
          @select="$emit('select', $event)"
        />
      </a-card>
    </a-col>

    <a-col :xs="24" :xl="17">
      <a-card :bordered="false" class="page-card" title="组织详情列表">
        <a-table
          row-key="id"
          :columns="columns"
          :data-source="dataSource"
          :pagination="pagination"
          :loading="loading"
          @change="$emit('table-change', $event)"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'parentName'">
              {{ parentName(record.parentId) }}
            </template>
            <template v-else-if="column.key === 'actions'">
              <a-space wrap>
                <a-button type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
                <a-button danger type="link" size="small" @click="$emit('remove', record.id)">
                  删除
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-card>
    </a-col>
  </a-row>
</template>

<script setup>
defineProps({
  filters: { type: Object, required: true },
  treeData: { type: Array, default: () => [] },
  selectedKeys: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] },
  dataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  parentName: { type: Function, required: true },
});

defineEmits(["query", "create", "select", "table-change", "edit", "remove"]);
</script>
