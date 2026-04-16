<template>
  <div>
    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12" :xl="8">
            <a-form-item label="用户检索">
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
        </a-row>
        <div class="table-toolbar">
          <a-button type="primary" @click="$emit('query')">查询</a-button>
          <a-button @click="$emit('reset')">重置</a-button>
        </div>
      </a-form>
    </a-card>

    <div class="permission-assignment-layout">
      <a-card :bordered="false" class="page-card" title="待分配用户">
        <template #extra>
          <span class="page-description">已选 {{ selectedUsers.length }} 人</span>
        </template>

        <a-table
          row-key="id"
          :columns="userColumns"
          :data-source="userDataSource"
          :pagination="pagination"
          :loading="loading"
          :row-selection="rowSelection"
          @change="$emit('table-change', $event)"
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

      <a-card :bordered="false" class="page-card" title="角色与权限分配">
        <template v-if="selectedUsers.length">
          <div class="selected-user-tags">
            <a-tag v-for="user in selectedUsers" :key="user.id" color="blue">
              {{ user.realName }} / {{ user.username }}
            </a-tag>
          </div>

          <a-alert
            v-if="selectedUsers.length > 1"
            type="info"
            show-icon
            style="margin-bottom: 16px"
            message="当前为批量角色分配"
            description="保存后会将所选用户的角色统一更新为右侧勾选结果，权限会按角色实时生效。"
          />

          <a-form layout="vertical">
            <a-form-item label="角色分配">
              <div class="selection-panel">
                <a-checkbox-group v-model:value="assignmentForm.roleIds">
                  <a-row>
                    <a-col v-for="item in roleOptions" :key="item.value" :span="24">
                      <a-checkbox :value="item.value">{{ item.label }}</a-checkbox>
                    </a-col>
                  </a-row>
                </a-checkbox-group>
              </div>
            </a-form-item>

            <a-form-item label="直接权限">
              <div class="selection-panel">
                <a-checkbox-group v-model:value="assignmentForm.directPermissionIds">
                  <a-row>
                    <a-col v-for="item in permissionOptions" :key="item.value" :span="24">
                      <a-checkbox :value="item.value">{{ item.label }}</a-checkbox>
                    </a-col>
                  </a-row>
                </a-checkbox-group>
              </div>
            </a-form-item>

            <a-form-item label="权限结果预览">
              <div class="permission-preview-list">
                <a-tag v-for="item in permissionPreview" :key="item.id" color="processing">
                  {{ item.permName }} / {{ item.permCode }}
                </a-tag>
                <span v-if="permissionPreview.length === 0" class="page-description">
                  当前未勾选角色，暂无生效权限。
                </span>
              </div>
            </a-form-item>
          </a-form>

          <a-button type="primary" :loading="submitLoading" @click="$emit('save')">
            保存权限分配
          </a-button>
        </template>

        <a-empty v-else description="请先在左侧选择一个或多个用户" />
      </a-card>
    </div>
  </div>
</template>

<script setup>
defineProps({
  filters: { type: Object, required: true },
  organizationOptions: { type: Array, default: () => [] },
  userColumns: { type: Array, default: () => [] },
  userDataSource: { type: Array, default: () => [] },
  pagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  rowSelection: { type: Object, default: () => ({}) },
  selectedUsers: { type: Array, default: () => [] },
  roleOptions: { type: Array, default: () => [] },
  permissionOptions: { type: Array, default: () => [] },
  permissionPreview: { type: Array, default: () => [] },
  assignmentForm: { type: Object, required: true },
  submitLoading: { type: Boolean, default: false },
});

defineEmits(["query", "reset", "table-change", "save"]);
</script>
