<template>
  <div class="page-shell">
    <AdminStatsCards :items="statCards" />
    <AdminPageHeader :create-label="currentCreateLabel" @refresh="loadAll" @create-current="openCurrentModal" />

    <a-alert
      v-if="error"
      type="error"
      show-icon
      :message="error"
      closable
      @close="error = ''"
    />

    <a-tabs v-model:activeKey="activeTab" type="card" @change="handleTabChange">
      <a-tab-pane key="users" tab="用户管理">
        <UserManagementSection
          :filters="userFilters"
          :organization-options="organizationOptions"
          :status-options="userStatusFilterOptions"
          :selected-count="selectedUserIds.length"
          :columns="userColumns"
          :data-source="pagedUsers"
          :pagination="userPagination"
          :loading="loading.users"
          :row-selection="userRowSelection"
          @query="loadUsers"
          @reset="resetUserFilters"
          @batch-enable="batchChangeStatus(1)"
          @batch-disable="batchChangeStatus(0)"
          @batch-reset-password="batchResetPassword"
          @table-change="handleUserTableChange"
          @edit="openUserModal"
          @toggle-status="changeUserStatus"
          @reset-password="resetSinglePassword"
          @remove="removeUser"
        />
      </a-tab-pane>

      <a-tab-pane key="organizations" tab="组织管理">
        <OrganizationManagementSection
          :filters="orgFilters"
          :tree-data="organizationTreeData"
          :selected-keys="selectedOrgKeys"
          :columns="organizationColumns"
          :data-source="pagedOrganizations"
          :pagination="organizationPagination"
          :loading="loading.organizations"
          :parent-name="orgParentName"
          @query="loadOrganizations"
          @create="openOrgModal()"
          @select="handleOrgSelect"
          @table-change="handleOrganizationTableChange"
          @edit="openOrgModal"
          @remove="removeOrganization"
        />
      </a-tab-pane>

      <a-tab-pane key="roles" tab="角色管理">
        <RoleManagementSection
          :filters="roleFilters"
          :columns="roleColumns"
          :data-source="pagedRoles"
          :pagination="rolePagination"
          :loading="loading.roles"
          @query="loadRoles"
          @create="openRoleModal()"
          @table-change="handleRoleTableChange"
          @edit="openRoleModal"
          @remove="removeRole"
        />
      </a-tab-pane>

      <a-tab-pane key="permissions" tab="权限管理">
        <PermissionManagementSection
          :filters="permissionFilters"
          :columns="permissionColumns"
          :data-source="pagedPermissions"
          :pagination="permissionPagination"
          :loading="loading.permissions"
          :parent-name="permissionParentName"
          @query="loadPermissions"
          @create="openPermissionModal()"
          @table-change="handlePermissionTableChange"
          @edit="openPermissionModal"
          @remove="removePermission"
        />
      </a-tab-pane>

      <a-tab-pane key="logs" tab="操作日志">
        <AdminLogsSection
          :columns="logColumns"
          :data-source="pagedLogs"
          :pagination="logPagination"
          :loading="loading.logs"
          @refresh="loadLogs"
          @table-change="handleLogTableChange"
        />
      </a-tab-pane>
    </a-tabs>

    <UserEditorModal
      ref="userFormRef"
      :state="userModal"
      :rules="userRules"
      :organization-options="organizationOptions"
      :role-options="roleCheckOptions"
      :permission-options="permissionCheckOptions"
      @submit="submitUser"
      @close="userModal.visible = false"
    />

    <OrganizationEditorModal
      ref="orgFormRef"
      :state="orgModal"
      :rules="orgRules"
      :parent-options="orgParentOptions"
      :leader-options="leaderOptions"
      @submit="submitOrganization"
      @close="orgModal.visible = false"
    />

    <RoleEditorModal
      ref="roleFormRef"
      :state="roleModal"
      :rules="roleRules"
      :permission-options="permissionCheckOptions"
      @submit="submitRole"
      @close="roleModal.visible = false"
    />

    <PermissionEditorModal
      ref="permissionFormRef"
      :state="permissionModal"
      :rules="permissionRules"
      :type-options="permissionTypeOptions"
      :parent-options="permissionParentOptions"
      @submit="submitPermission"
      @close="permissionModal.visible = false"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import AdminLogsSection from "../components/admin/AdminLogsSection.vue";
import AdminPageHeader from "../components/admin/AdminPageHeader.vue";
import AdminStatsCards from "../components/admin/AdminStatsCards.vue";
import OrganizationEditorModal from "../components/admin/OrganizationEditorModal.vue";
import OrganizationManagementSection from "../components/admin/OrganizationManagementSection.vue";
import PermissionEditorModal from "../components/admin/PermissionEditorModal.vue";
import PermissionManagementSection from "../components/admin/PermissionManagementSection.vue";
import RoleEditorModal from "../components/admin/RoleEditorModal.vue";
import RoleManagementSection from "../components/admin/RoleManagementSection.vue";
import UserEditorModal from "../components/admin/UserEditorModal.vue";
import UserManagementSection from "../components/admin/UserManagementSection.vue";
import {
  batchResetAdminUserPassword,
  batchSetAdminUserStatus,
  createAdminUser,
  createOrganization,
  createPermission,
  createRole,
  deleteAdminUser,
  deleteOrganization,
  deletePermission,
  deleteRole,
  fetchAdminLogs,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchOrganizationTree,
  fetchOrganizations,
  fetchPermissions,
  fetchRoles,
  resetAdminUserPassword,
  setAdminUserStatus,
  updateAdminUser,
  updateOrganization,
  updatePermission,
  updateRole,
} from "../api/admin";

const route = useRoute();
const router = useRouter();

const routeTabMap = {
  "/system/users": "users",
  "/system/organizations": "organizations",
  "/system/roles": "roles",
  "/system/permissions": "permissions",
  "/system/logs": "logs",
};

const tabRouteMap = {
  users: "/system/users",
  organizations: "/system/organizations",
  roles: "/system/roles",
  permissions: "/system/permissions",
  logs: "/system/logs",
};

const activeTab = ref("users");
const error = ref("");
const overview = reactive({
  stats: { userCount: 0, orgCount: 0, roleCount: 0, permissionCount: 0 },
});
const loading = reactive({
  users: false,
  organizations: false,
  roles: false,
  permissions: false,
  logs: false,
});

const users = ref([]);
const userOptions = ref([]);
const organizations = ref([]);
const orgTree = ref([]);
const roles = ref([]);
const permissions = ref([]);
const logs = ref([]);
const selectedOrgId = ref(null);
const selectedUserIds = ref([]);

const userFilters = reactive({ keyword: "", orgId: undefined, status: undefined });
const orgFilters = reactive({ keyword: "" });
const roleFilters = reactive({ keyword: "" });
const permissionFilters = reactive({ keyword: "" });

const userPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const organizationPagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
});
const rolePagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const permissionPagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
});
const logPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });

const userFormRef = ref();
const orgFormRef = ref();
const roleFormRef = ref();
const permissionFormRef = ref();

const userModal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {
    username: "",
    realName: "",
    phone: "",
    email: "",
    orgId: undefined,
    roleIds: [],
    directPermissionIds: [],
  },
});

const orgModal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {
    orgCode: "",
    orgName: "",
    parentId: undefined,
    leaderId: undefined,
    contact: "",
  },
});

const roleModal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {
    roleName: "",
    roleDesc: "",
    permissionIds: [],
  },
});

const permissionModal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {
    permName: "",
    permCode: "",
    permType: 1,
    parentId: undefined,
  },
});

const userRules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  realName: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  orgId: [{ required: true, message: "请选择所属组织", trigger: "change" }],
  phone: [{ pattern: /^$|^1\d{10}$/, message: "请输入合法手机号", trigger: "blur" }],
  email: [{ type: "email", message: "请输入合法邮箱", trigger: "blur" }],
};

const orgRules = {
  orgCode: [{ required: true, message: "请输入组织编码", trigger: "blur" }],
  orgName: [{ required: true, message: "请输入组织名称", trigger: "blur" }],
};

const roleRules = {
  roleName: [{ required: true, message: "请输入角色名称", trigger: "blur" }],
};

const permissionRules = {
  permName: [{ required: true, message: "请输入权限名称", trigger: "blur" }],
  permCode: [{ required: true, message: "请输入权限编码", trigger: "blur" }],
  permType: [{ required: true, message: "请选择权限类型", trigger: "change" }],
};

const userColumns = [
  { title: "用户名", dataIndex: "username", key: "username" },
  { title: "姓名", dataIndex: "realName", key: "realName" },
  { title: "手机号", dataIndex: "phone", key: "phone" },
  { title: "邮箱", dataIndex: "email", key: "email" },
  { title: "所属组织", dataIndex: "orgName", key: "orgName" },
  { title: "角色", key: "roles" },
  { title: "状态", key: "status", width: 110 },
  { title: "首次改密", key: "forceChangePassword", width: 100 },
  { title: "操作", key: "actions", width: 240 },
];

const organizationColumns = [
  { title: "组织编码", dataIndex: "orgCode", key: "orgCode" },
  { title: "组织名称", dataIndex: "orgName", key: "orgName" },
  { title: "父级组织", key: "parentName" },
  { title: "负责人", dataIndex: "leaderName", key: "leaderName" },
  { title: "联系方式", dataIndex: "contact", key: "contact" },
  { title: "操作", key: "actions", width: 160 },
];

const roleColumns = [
  { title: "角色名称", dataIndex: "roleName", key: "roleName" },
  { title: "角色描述", dataIndex: "roleDesc", key: "roleDesc" },
  { title: "权限范围", key: "permissionNames" },
  { title: "关联用户数", dataIndex: "boundUserCount", key: "boundUserCount", align: "right" },
  { title: "操作", key: "actions", width: 160 },
];

const permissionColumns = [
  { title: "权限名称", dataIndex: "permName", key: "permName" },
  { title: "权限编码", dataIndex: "permCode", key: "permCode" },
  { title: "权限类型", key: "permType", width: 120 },
  { title: "父级权限", key: "parentName" },
  { title: "操作", key: "actions", width: 160 },
];

const logColumns = [
  { title: "操作人", dataIndex: "operateUser", key: "operateUser" },
  { title: "操作类型", dataIndex: "operateType", key: "operateType" },
  { title: "对象", customRender: ({ record }) => `${record.targetType || "-"} ${record.targetId || ""}` },
  { title: "内容", dataIndex: "operateContent", key: "operateContent" },
  { title: "IP", dataIndex: "ipAddress", key: "ipAddress" },
  { title: "时间", dataIndex: "operateTime", key: "operateTime", width: 180 },
];

const permissionTypeOptions = [
  { label: "功能权限", value: 1 },
  { label: "数据权限", value: 2 },
];

const userStatusFilterOptions = [
  { label: "启用", value: 1 },
  { label: "禁用", value: 0 },
];

const statCards = computed(() => [
  { label: "用户数", value: overview.stats.userCount, note: "平台账户总量" },
  { label: "组织数", value: overview.stats.orgCount, note: "医院后勤组织层级" },
  { label: "角色数", value: overview.stats.roleCount, note: "权限角色配置" },
  { label: "权限数", value: overview.stats.permissionCount, note: "功能与数据权限项" },
]);

const currentCreateLabel = computed(() => {
  return {
    users: "新增用户",
    organizations: "新增组织",
    roles: "新增角色",
    permissions: "新增权限",
    logs: "刷新日志",
  }[activeTab.value] || "新增记录";
});

const organizationOptions = computed(() =>
  organizations.value.map((item) => ({ label: item.orgName, value: item.id }))
);

const roleCheckOptions = computed(() =>
  roles.value.map((item) => ({ label: item.roleName, value: item.id }))
);

const permissionCheckOptions = computed(() =>
  permissions.value.map((item) => ({
    label: `${item.permName} / ${item.permCode}`,
    value: item.id,
  }))
);

const leaderOptions = computed(() =>
  enabledUsers.value.map((item) => ({ label: item.realName, value: item.id }))
);

const orgParentOptions = computed(() =>
  organizations.value
    .filter((item) => item.id !== orgModal.editId)
    .map((item) => ({ label: item.orgName, value: item.id }))
);

const permissionParentOptions = computed(() =>
  permissions.value
    .filter((item) => item.id !== permissionModal.editId)
    .map((item) => ({ label: item.permName, value: item.id }))
);

const enabledUsers = computed(() => userOptions.value.filter((item) => item.status === 1));
const organizationTreeData = computed(() => mapOrgTree(orgTree.value));
const selectedOrgKeys = computed(() => (selectedOrgId.value ? [selectedOrgId.value] : []));

const filteredOrganizations = computed(() => {
  const keyword = (orgFilters.keyword || "").trim().toLowerCase();
  let rows = organizations.value;
  if (selectedOrgId.value) {
    rows = rows.filter(
      (item) => item.id === selectedOrgId.value || item.parentId === selectedOrgId.value
    );
  }
  if (keyword) {
    rows = rows.filter((item) =>
      [item.orgCode, item.orgName, item.contact].join(" ").toLowerCase().includes(keyword)
    );
  }
  organizationPagination.total = rows.length;
  return rows;
});

const filteredRoles = computed(() => {
  const keyword = (roleFilters.keyword || "").trim().toLowerCase();
  const rows = !keyword
    ? roles.value
    : roles.value.filter((item) =>
        [item.roleName, item.roleDesc].join(" ").toLowerCase().includes(keyword)
      );
  rolePagination.total = rows.length;
  return rows;
});

const filteredPermissions = computed(() => {
  const keyword = (permissionFilters.keyword || "").trim().toLowerCase();
  const rows = !keyword
    ? permissions.value
    : permissions.value.filter((item) =>
        [item.permName, item.permCode].join(" ").toLowerCase().includes(keyword)
      );
  permissionPagination.total = rows.length;
  return rows;
});

const pagedUsers = computed(() => {
  userPagination.total = users.value.length;
  return paginate(users.value, userPagination);
});

const pagedOrganizations = computed(() => paginate(filteredOrganizations.value, organizationPagination));
const pagedRoles = computed(() => paginate(filteredRoles.value, rolePagination));
const pagedPermissions = computed(() => paginate(filteredPermissions.value, permissionPagination));
const pagedLogs = computed(() => {
  logPagination.total = logs.value.length;
  return paginate(logs.value, logPagination);
});

const userRowSelection = computed(() => ({
  selectedRowKeys: selectedUserIds.value,
  onChange: (keys) => {
    selectedUserIds.value = keys;
  },
}));

function paginate(list, pagination) {
  const start = (pagination.current - 1) * pagination.pageSize;
  return list.slice(start, start + pagination.pageSize);
}

function mapOrgTree(items = []) {
  return items.map((item) => ({
    key: item.id,
    title: `${item.orgName} (${item.orgCode})`,
    children: mapOrgTree(item.children || []),
  }));
}

function normalizeIds(values) {
  return (values || []).map(Number);
}

function orgParentName(parentId) {
  return organizations.value.find((item) => item.id === parentId)?.orgName || "-";
}

function permissionParentName(parentId) {
  return permissions.value.find((item) => item.id === parentId)?.permName || "-";
}

function syncTabWithRoute() {
  activeTab.value = routeTabMap[route.path] || "users";
}

function handleTabChange(tabKey) {
  const targetPath = tabRouteMap[tabKey];
  if (targetPath && route.path !== targetPath) {
    router.push(targetPath);
  }
}

function openCurrentModal() {
  if (activeTab.value === "users") return openUserModal();
  if (activeTab.value === "organizations") return openOrgModal();
  if (activeTab.value === "roles") return openRoleModal();
  if (activeTab.value === "permissions") return openPermissionModal();
  return loadLogs();
}

function handleUserTableChange(pagination) {
  userPagination.current = pagination.current;
  userPagination.pageSize = pagination.pageSize;
}

function handleOrganizationTableChange(pagination) {
  organizationPagination.current = pagination.current;
  organizationPagination.pageSize = pagination.pageSize;
}

function handleRoleTableChange(pagination) {
  rolePagination.current = pagination.current;
  rolePagination.pageSize = pagination.pageSize;
}

function handlePermissionTableChange(pagination) {
  permissionPagination.current = pagination.current;
  permissionPagination.pageSize = pagination.pageSize;
}

function handleLogTableChange(pagination) {
  logPagination.current = pagination.current;
  logPagination.pageSize = pagination.pageSize;
}

function handleOrgSelect(keys) {
  selectedOrgId.value = keys[0] || null;
  organizationPagination.current = 1;
}

function resetUserFilters() {
  userFilters.keyword = "";
  userFilters.orgId = undefined;
  userFilters.status = undefined;
  userPagination.current = 1;
  loadUsers();
}

async function loadOverview() {
  const data = await fetchAdminOverview();
  overview.stats = data.stats;
}

async function loadUsers() {
  loading.users = true;
  try {
    users.value = await fetchAdminUsers({
      keyword: userFilters.keyword,
      orgId: userFilters.orgId,
      status: userFilters.status,
    });
    userPagination.current = 1;
    selectedUserIds.value = [];
  } finally {
    loading.users = false;
  }
}

async function loadUserOptions() {
  userOptions.value = await fetchAdminUsers();
}

async function loadOrganizations() {
  loading.organizations = true;
  try {
    organizations.value = await fetchOrganizations();
    orgTree.value = await fetchOrganizationTree();
    organizationPagination.current = 1;
  } finally {
    loading.organizations = false;
  }
}

async function loadRoles() {
  loading.roles = true;
  try {
    roles.value = await fetchRoles();
    rolePagination.current = 1;
  } finally {
    loading.roles = false;
  }
}

async function loadPermissions() {
  loading.permissions = true;
  try {
    permissions.value = await fetchPermissions();
    permissionPagination.current = 1;
  } finally {
    loading.permissions = false;
  }
}

async function loadLogs() {
  loading.logs = true;
  try {
    logs.value = await fetchAdminLogs();
    logPagination.current = 1;
  } finally {
    loading.logs = false;
  }
}

async function loadAll() {
  error.value = "";
  try {
    await Promise.all([
      loadOverview(),
      loadUsers(),
      loadUserOptions(),
      loadOrganizations(),
      loadRoles(),
      loadPermissions(),
      loadLogs(),
    ]);
  } catch (err) {
    error.value = err.message;
  }
}

function openUserModal(user = null) {
  userModal.visible = true;
  userModal.mode = user ? "edit" : "create";
  userModal.editId = user?.id || null;
  userModal.form = {
    username: user?.username || "",
    realName: user?.realName || "",
    phone: user?.phone || "",
    email: user?.email || "",
    orgId: user?.orgId || undefined,
    roleIds: [...(user?.roleIds || [])],
    directPermissionIds: [...(user?.directPermissionIds || [])],
  };
}

async function submitUser() {
  error.value = "";
  try {
    await userFormRef.value?.validate();
    const payload = {
      ...userModal.form,
      orgId: Number(userModal.form.orgId),
      roleIds: normalizeIds(userModal.form.roleIds),
      directPermissionIds: normalizeIds(userModal.form.directPermissionIds),
    };
    if (userModal.mode === "create") {
      await createAdminUser(payload);
      message.success("用户创建成功");
    } else {
      await updateAdminUser(userModal.editId, payload);
      message.success("用户更新成功");
    }
    userModal.visible = false;
    await loadAll();
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message;
  }
}

async function changeUserStatus(user) {
  error.value = "";
  try {
    await setAdminUserStatus(user.id, user.status === 1 ? 0 : 1);
    message.success("用户状态已更新");
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function batchChangeStatus(status) {
  error.value = "";
  try {
    await batchSetAdminUserStatus(selectedUserIds.value, status);
    message.success(status === 1 ? "批量启用成功" : "批量禁用成功");
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function resetSinglePassword(id) {
  error.value = "";
  try {
    const result = await resetAdminUserPassword(id);
    Modal.success({
      title: "密码已重置",
      content: `默认密码：${result.defaultPassword}`,
    });
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function batchResetPassword() {
  error.value = "";
  try {
    const result = await batchResetAdminUserPassword(selectedUserIds.value);
    Modal.success({
      title: "批量重置完成",
      content: `默认密码：${result.defaultPassword}`,
    });
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

function removeUser(id) {
  Modal.confirm({
    title: "确认删除该用户？",
    content: "删除后会保留历史记录，但该账户将无法继续使用。",
    async onOk() {
      error.value = "";
      try {
        await deleteAdminUser(id);
        message.success("用户已删除");
        await loadAll();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function openOrgModal(org = null) {
  orgModal.visible = true;
  orgModal.mode = org ? "edit" : "create";
  orgModal.editId = org?.id || null;
  orgModal.form = {
    orgCode: org?.orgCode || "",
    orgName: org?.orgName || "",
    parentId: org?.parentId || undefined,
    leaderId: org?.leaderId || undefined,
    contact: org?.contact || "",
  };
}

async function submitOrganization() {
  error.value = "";
  try {
    await orgFormRef.value?.validate();
    const payload = {
      ...orgModal.form,
      parentId: orgModal.form.parentId ? Number(orgModal.form.parentId) : null,
      leaderId: orgModal.form.leaderId ? Number(orgModal.form.leaderId) : null,
    };
    if (orgModal.mode === "create") {
      await createOrganization(payload);
      message.success("组织创建成功");
    } else {
      await updateOrganization(orgModal.editId, payload);
      message.success("组织更新成功");
    }
    orgModal.visible = false;
    await loadAll();
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message;
  }
}

function removeOrganization(id) {
  Modal.confirm({
    title: "确认删除该组织？",
    content: "请先确认该组织没有未处理的关联业务。",
    async onOk() {
      error.value = "";
      try {
        await deleteOrganization(id);
        message.success("组织已删除");
        await loadAll();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function openRoleModal(role = null) {
  roleModal.visible = true;
  roleModal.mode = role ? "edit" : "create";
  roleModal.editId = role?.id || null;
  roleModal.form = {
    roleName: role?.roleName || "",
    roleDesc: role?.roleDesc || "",
    permissionIds: [...(role?.permissionIds || [])],
  };
}

async function submitRole() {
  error.value = "";
  try {
    await roleFormRef.value?.validate();
    const payload = {
      ...roleModal.form,
      permissionIds: normalizeIds(roleModal.form.permissionIds),
    };
    if (roleModal.mode === "create") {
      await createRole(payload);
      message.success("角色创建成功");
    } else {
      await updateRole(roleModal.editId, payload);
      message.success("角色更新成功");
    }
    roleModal.visible = false;
    await loadAll();
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message;
  }
}

function removeRole(id) {
  Modal.confirm({
    title: "确认删除该角色？",
    async onOk() {
      error.value = "";
      try {
        await deleteRole(id);
        message.success("角色已删除");
        await loadAll();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function openPermissionModal(permission = null) {
  permissionModal.visible = true;
  permissionModal.mode = permission ? "edit" : "create";
  permissionModal.editId = permission?.id || null;
  permissionModal.form = {
    permName: permission?.permName || "",
    permCode: permission?.permCode || "",
    permType: permission?.permType || 1,
    parentId: permission?.parentId || undefined,
  };
}

async function submitPermission() {
  error.value = "";
  try {
    await permissionFormRef.value?.validate();
    const payload = {
      ...permissionModal.form,
      parentId: permissionModal.form.parentId ? Number(permissionModal.form.parentId) : null,
      permType: Number(permissionModal.form.permType),
    };
    if (permissionModal.mode === "create") {
      await createPermission(payload);
      message.success("权限创建成功");
    } else {
      await updatePermission(permissionModal.editId, payload);
      message.success("权限更新成功");
    }
    permissionModal.visible = false;
    await loadAll();
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message;
  }
}

function removePermission(id) {
  Modal.confirm({
    title: "确认删除该权限？",
    async onOk() {
      error.value = "";
      try {
        await deletePermission(id);
        message.success("权限已删除");
        await loadAll();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

onMounted(loadAll);

watch(
  () => route.path,
  () => {
    syncTabWithRoute();
  },
  { immediate: true }
);
</script>
