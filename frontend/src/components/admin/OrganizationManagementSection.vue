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
            <a-button v-if="canCreate" @click="$emit('create')">新增组织</a-button>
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
      <div class="page-shell">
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
                  <a-button v-if="canEdit" type="link" size="small" @click="$emit('edit', record)">
                    编辑
                  </a-button>
                  <a-button v-if="canDelete" danger type="link" size="small" @click="$emit('remove', record.id)">
                    删除
                  </a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>

        <a-card
          v-if="selectedOrgName"
          :bordered="false"
          class="page-card"
          :title="`${selectedOrgName} 关联用户列表`"
        >
          <a-table
            row-key="id"
            :columns="relatedColumns"
            :data-source="relatedUsers"
            :pagination="false"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'roles'">
                {{ record.roleNames?.join("、") || "-" }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="record.status === 1 ? 'green' : 'red'" class="status-tag">
                  {{ record.status === 1 ? "启用" : "禁用" }}
                </a-tag>
              </template>
            </template>
          </a-table>
        </a-card>
      </div>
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
  selectedOrgName: { type: String, default: "" },
  relatedUsers: { type: Array, default: () => [] },
  relatedColumns: { type: Array, default: () => [] },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
});

defineEmits(["query", "create", "select", "table-change", "edit", "remove"]);
</script>
