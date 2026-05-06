<template>
  <div class="page-shell">
    <AdminPageHeader
      :title="headerTitle"
      :description="headerDescription"
      :create-label="currentCreateLabel"
      :show-create-button="showCreateButton"
      :show-log-button="showLogShortcut"
      log-label="查看日志"
      @refresh="refreshCurrentView"
      @create-current="openCurrentModal"
      @open-logs="openLogPage"
    />

    <a-alert
      v-if="error"
      type="error"
      show-icon
      :message="error"
      closable
      @close="error = ''"
    />

    <UserManagementSection
      v-if="activeView === 'users'"
      :filters="userFilters"
      :organization-options="organizationOptions"
      :status-options="userStatusFilterOptions"
      :selected-count="selectedUserIds.length"
      :columns="userColumns"
      :data-source="pagedUsers"
      :pagination="userPagination"
      :loading="loading.users"
      :row-selection="userRowSelection"
      :can-edit="canEditUsers"
      :can-toggle-status="canEditUsers"
      :can-reset-password="canResetUserPasswords"
      :can-delete="canEditUsers"
      :can-batch-enable="canEditUsers"
      :can-batch-disable="canEditUsers"
      :can-batch-reset-password="canResetUserPasswords"
      @query="loadUsers"
      @reset="resetUserFilters"
      @table-change="handleUserTableChange"
      @edit="openUserModal"
      @toggle-status="changeUserStatus"
      @reset-password="resetSinglePassword"
      @remove="removeUser"
      @batch-enable="batchChangeStatus(1)"
      @batch-disable="batchChangeStatus(0)"
      @batch-reset-password="batchResetPassword"
    />

    <OrganizationManagementSection
      v-else-if="activeView === 'organizations'"
      :filters="orgFilters"
      :tree-data="organizationTreeData"
      :selected-keys="selectedOrgKeys"
      :columns="organizationColumns"
      :data-source="pagedOrganizations"
      :pagination="organizationPagination"
      :loading="loading.organizations"
      :parent-name="orgParentName"
      :selected-org-name="selectedOrgName"
      :related-users="selectedOrgUsers"
      :related-columns="relatedUserColumns"
      :can-edit="canManageOrganizations"
      :can-delete="canManageOrganizations"
      @query="loadOrganizations"
      @select="handleOrgSelect"
      @table-change="handleOrganizationTableChange"
      @edit="openOrgModal"
      @remove="removeOrganization"
    />

    <RoleManagementSection
      v-else-if="activeView === 'roles'"
      :filters="roleFilters"
      :columns="roleColumns"
      :data-source="pagedRoles"
      :pagination="rolePagination"
      :loading="loading.roles"
      :can-edit="canManageRoles"
      :can-configure-permissions="canManageRoles"
      :can-remove="canManageRoles"
      @query="loadRoles"
      @table-change="handleRoleTableChange"
      @edit="openRoleModal"
      @configure-permissions="openRoleModal"
      @remove="removeRole"
    />

    <div v-else-if="activeView === 'permissions'">
      <a-tabs v-model:activeKey="permissionTab" @change="handlePermissionTabChange">
        <a-tab-pane key="management" tab="权限管理">
          <PermissionManagementSection
            :filters="permissionFilters"
            :columns="permissionColumns"
            :data-source="pagedPermissions"
            :pagination="permissionPagination"
            :loading="loading.permissions"
            :parent-name="permissionParentName"
            :can-edit="canManagePermissions"
            :can-remove="canManagePermissions"
            @query="loadPermissions"
            @table-change="handlePermissionTableChange"
            @edit="openPermissionModal"
            @remove="removePermission"
          />
        </a-tab-pane>

        <a-tab-pane v-if="canManagePermissionAssignments" key="assignment" tab="角色分配">
          <PermissionAssignmentSection
            :filters="assignmentFilters"
            :organization-options="organizationOptions"
            :user-columns="assignmentUserColumns"
            :user-data-source="pagedAssignmentUsers"
            :pagination="assignmentPagination"
            :loading="loading.userOptions"
            :row-selection="assignmentUserRowSelection"
            :selected-users="selectedAssignmentUsers"
            :role-options="roleCheckOptions"
            :permission-preview="assignmentPermissionPreview"
            :assignment-form="permissionAssignmentForm"
            :submit-loading="assignmentSubmitting"
            :can-save="canManagePermissionAssignments"
            @query="handleAssignmentQuery"
            @reset="resetAssignmentFilters"
            @table-change="handleAssignmentTableChange"
            @save="submitPermissionAssignment"
          />
        </a-tab-pane>
      </a-tabs>
    </div>

    <AdminLogsSection
      v-else
      :filters="logFilters"
      :type-options="logTypeOptions"
      :columns="logColumns"
      :data-source="pagedLogs"
      :pagination="logPagination"
      :loading="loading.logs"
      @refresh="loadLogs"
      @query="handleLogQuery"
      @reset="resetLogFilters"
      @table-change="handleLogTableChange"
    />

    <UserEditorModal
      ref="userFormRef"
      :state="userModal"
      :rules="userRules"
      :organization-options="organizationOptions"
      :role-options="roleCheckOptions"
      :show-role-selector="canAssignUserRoles"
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
import { computed, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import { useAuth } from "../composables/useAuth";
import { formatIpAddress, formatLogContent, formatLogTarget, logOperateTypeLabel } from "../utils/logDisplay";
import AdminLogsSection from "../components/admin/AdminLogsSection.vue";
import AdminPageHeader from "../components/admin/AdminPageHeader.vue";
import OrganizationEditorModal from "../components/admin/OrganizationEditorModal.vue";
import OrganizationManagementSection from "../components/admin/OrganizationManagementSection.vue";
import PermissionAssignmentSection from "../components/admin/PermissionAssignmentSection.vue";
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
const { hasPermission } = useAuth();

const routeViewMap = {
  "/system/users": "users",
  "/system/organizations": "organizations",
  "/system/roles": "roles",
  "/system/permissions": "permissions",
  "/system/logs": "logs",
};

const activeView = computed(() => routeViewMap[route.path] || "users");
const headerTitle = computed(() => route.meta.title || "系统管理");
const headerDescription = computed(
  () => route.meta.subtitle || "围绕用户、组织、角色、权限与操作日志完成系统基础治理。"
);

const canViewUsers = computed(() => hasPermission("sys:user:view"));
const canCreateUsers = computed(() => hasPermission("sys:user:add"));
const canEditUsers = computed(() => hasPermission("sys:user:edit"));
const canResetUserPasswords = computed(() => hasPermission("sys:user:reset-password"));
const canAssignUserRoles = computed(() => hasPermission("sys:permission:assign"));
const canManageOrganizations = computed(() => hasPermission("sys:org:manage"));
const canManageRoles = computed(() => hasPermission("sys:role:manage"));
const canManagePermissions = computed(() => hasPermission("sys:permission:assign"));
const canManagePermissionAssignments = computed(() => hasPermission("sys:permission:assign"));
const canViewLogs = computed(() => hasPermission("sys:log:view"));

const permissionTab = ref("management");
const assignmentSubmitting = ref(false);
const error = ref("");

const loading = reactive({
  users: false,
  userOptions: false,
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
const selectedAssignmentUserIds = ref([]);

const userFilters = reactive({ keyword: "", orgId: undefined, status: undefined });
const orgFilters = reactive({ keyword: "" });
const roleFilters = reactive({ keyword: "" });
const permissionFilters = reactive({ keyword: "" });
const assignmentFilters = reactive({ keyword: "", orgId: undefined });
const logFilters = reactive({ operateUser: "", operateType: undefined, timeRange: [] });

const userPagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});
const organizationPagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});
const rolePagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});
const permissionPagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});
const assignmentPagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});
const logPagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50"],
});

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

const permissionAssignmentForm = reactive({
  roleIds: [],
});

const userRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      pattern: /^[A-Za-z0-9_]{6,20}$/,
      message: "用户名需为 6-20 位字母、数字或下划线",
      trigger: "blur",
    },
  ],
  realName: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  orgId: [{ required: true, message: "请选择所属组织", trigger: "change" }],
  phone: [{ pattern: /^$|^1\d{10}$/, message: "请输入合法手机号", trigger: "blur" }],
  email: [{ type: "email", message: "请输入合法邮箱", trigger: "blur" }],
};

const orgRules = {
  orgCode: [
    { required: true, message: "请输入组织编码", trigger: "blur" },
    {
      pattern: /^[A-Za-z0-9]{4,10}$/,
      message: "组织编码需为 4-10 位字母或数字",
      trigger: "blur",
    },
  ],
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
  { title: "用户名", dataIndex: "username", key: "username", sorter: (a, b) => compareText(a.username, b.username) },
  { title: "姓名", dataIndex: "realName", key: "realName", sorter: (a, b) => compareText(a.realName, b.realName) },
  { title: "手机号", dataIndex: "phone", key: "phone" },
  { title: "邮箱", dataIndex: "email", key: "email" },
  { title: "所属组织", dataIndex: "orgName", key: "orgName", sorter: (a, b) => compareText(a.orgName, b.orgName) },
  { title: "角色", key: "roles" },
  { title: "状态", key: "status", width: 110, sorter: (a, b) => Number(a.status || 0) - Number(b.status || 0) },
  { title: "创建时间", dataIndex: "createTime", key: "createTime", width: 180, sorter: (a, b) => compareDate(a.createTime, b.createTime) },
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

const relatedUserColumns = [
  { title: "用户名", dataIndex: "username", key: "username" },
  { title: "姓名", dataIndex: "realName", key: "realName" },
  { title: "手机号", dataIndex: "phone", key: "phone" },
  { title: "角色", key: "roles" },
  { title: "状态", key: "status", width: 110 },
];

const roleColumns = [
  { title: "角色名称", dataIndex: "roleName", key: "roleName" },
  { title: "角色描述", dataIndex: "roleDesc", key: "roleDesc" },
  { title: "权限范围", key: "permissionNames" },
  { title: "关联用户数", dataIndex: "boundUserCount", key: "boundUserCount", align: "right" },
  { title: "操作", key: "actions", width: 200 },
];

const permissionColumns = [
  { title: "权限名称", dataIndex: "permName", key: "permName" },
  { title: "权限编码", dataIndex: "permCode", key: "permCode" },
  { title: "权限类型", key: "permType", width: 120 },
  { title: "父级权限", key: "parentName" },
  { title: "更新时间", dataIndex: "updateTime", key: "updateTime", width: 180 },
  { title: "操作", key: "actions", width: 160 },
];

const assignmentUserColumns = [
  { title: "用户名", dataIndex: "username", key: "username" },
  { title: "姓名", dataIndex: "realName", key: "realName" },
  { title: "所属组织", dataIndex: "orgName", key: "orgName" },
  { title: "当前角色", key: "roles" },
  { title: "状态", key: "status", width: 110 },
];

const logColumns = [
  { title: "操作人", dataIndex: "operateUser", key: "operateUser" },
  { title: "操作类型", dataIndex: "operateTypeText", key: "operateType" },
  { title: "对象", dataIndex: "targetText", key: "target" },
  { title: "内容", dataIndex: "operateContentText", key: "operateContent" },
  { title: "IP", dataIndex: "ipAddressText", key: "ipAddress" },
  { title: "时间", dataIndex: "operateTime", key: "operateTime", width: 180 },
];

const userStatusFilterOptions = [
  { label: "启用", value: 1 },
  { label: "禁用", value: 0 },
];

const permissionTypeOptions = [
  { label: "功能权限", value: 1 },
  { label: "数据权限", value: 2 },
];

const currentCreateLabel = computed(() => {
  return {
    users: "新增用户",
    organizations: "新增组织",
    roles: "新增角色",
    permissions: "新增权限",
  }[activeView.value] || "新增记录";
});

const showCreateButton = computed(() => {
  if (activeView.value === "users") return canCreateUsers.value;
  if (activeView.value === "organizations") return canManageOrganizations.value;
  if (activeView.value === "roles") return canManageRoles.value;
  if (activeView.value === "permissions") {
    return permissionTab.value === "management" && canManagePermissions.value;
  }
  return false;
});

const showLogShortcut = computed(() => activeView.value !== "logs" && canViewLogs.value);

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
  userOptions.value
    .filter((item) => item.status === 1)
    .map((item) => ({ label: item.realName, value: item.id }))
);

const orgParentOptions = computed(() =>
  organizations.value
    .filter((item) => item.id !== orgModal.editId)
    .map((item) => ({ label: item.orgName, value: item.id }))
);

const permissionParentOptions = computed(() =>
  permissions.value
    .filter((item) => item.id !== permissionModal.editId)
    .map((item) => ({ label: `${item.permName} / ${item.permCode}`, value: item.id }))
);

const organizationTreeData = computed(() => mapOrgTree(orgTree.value));
const selectedOrgKeys = computed(() => (selectedOrgId.value ? [selectedOrgId.value] : []));
const selectedOrgName = computed(
  () => organizations.value.find((item) => item.id === selectedOrgId.value)?.orgName || ""
);
const selectedOrgUsers = computed(() =>
  userOptions.value.filter((item) => item.orgId === selectedOrgId.value)
);

const filteredOrganizations = computed(() => {
  const keyword = (orgFilters.keyword || "").trim().toLowerCase();
  let rows = organizations.value;

  if (selectedOrgId.value) {
    rows = rows.filter((item) => item.id === selectedOrgId.value || item.parentId === selectedOrgId.value);
  }

  if (keyword) {
    rows = rows.filter((item) =>
      [item.orgCode, item.orgName, item.contact, item.leaderName].join(" ").toLowerCase().includes(keyword)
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
        [item.roleName, item.roleDesc, ...(item.permissionNames || [])].join(" ").toLowerCase().includes(keyword)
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

const filteredAssignmentUsers = computed(() => {
  const keyword = (assignmentFilters.keyword || "").trim().toLowerCase();
  const orgId = assignmentFilters.orgId ? Number(assignmentFilters.orgId) : null;
  let rows = userOptions.value;

  if (orgId) {
    rows = rows.filter((item) => item.orgId === orgId);
  }

  if (keyword) {
    rows = rows.filter((item) =>
      [item.username, item.realName, item.phone, item.email, item.orgName].join(" ").toLowerCase().includes(keyword)
    );
  }

  assignmentPagination.total = rows.length;
  return rows;
});

const filteredLogs = computed(() => {
  const operateUser = (logFilters.operateUser || "").trim().toLowerCase();
  const operateType = logFilters.operateType;
  const [start, end] = Array.isArray(logFilters.timeRange) ? logFilters.timeRange : [];

  const rows = logs.value.filter((item) => {
    if (operateUser && !String(item.operateUser || "").toLowerCase().includes(operateUser)) {
      return false;
    }
    if (operateType && item.operateType !== operateType) {
      return false;
    }
    if (start && end) {
      const time = new Date(item.operateTime).getTime();
      const startTime = typeof start.valueOf === "function" ? start.valueOf() : new Date(start).getTime();
      const endTime = typeof end.valueOf === "function" ? end.valueOf() : new Date(end).getTime();
      if (time < startTime || time > endTime) {
        return false;
      }
    }
    return true;
  });

  logPagination.total = rows.length;
  return rows;
});

const selectedAssignmentUsers = computed(() =>
  userOptions.value.filter((item) => selectedAssignmentUserIds.value.includes(item.id))
);

const assignmentPermissionPreview = computed(() => {
  const permissionIdSet = new Set();
  const targetRoleIds = normalizeIds(permissionAssignmentForm.roleIds);

  roles.value.forEach((role) => {
    if (!targetRoleIds.includes(role.id)) return;
    (role.permissionIds || []).forEach((permissionId) => permissionIdSet.add(Number(permissionId)));
  });

  return permissions.value.filter((item) => permissionIdSet.has(Number(item.id)));
});

const logTypeOptions = computed(() =>
  [...new Set(logs.value.map((item) => item.operateType).filter(Boolean))].map((item) => ({
    label: logOperateTypeLabel(item),
    value: item,
  }))
);

const pagedUsers = computed(() => {
  userPagination.total = users.value.length;
  return paginate(users.value, userPagination);
});
const pagedOrganizations = computed(() => paginate(filteredOrganizations.value, organizationPagination));
const pagedRoles = computed(() => paginate(filteredRoles.value, rolePagination));
const pagedPermissions = computed(() => paginate(filteredPermissions.value, permissionPagination));
const pagedAssignmentUsers = computed(() => paginate(filteredAssignmentUsers.value, assignmentPagination));
const pagedLogs = computed(() => paginate(filteredLogs.value.map(formatAdminLogRow), logPagination));

const userRowSelection = computed(() => {
  if (!canEditUsers.value && !canResetUserPasswords.value) return undefined;
  return {
    selectedRowKeys: selectedUserIds.value,
    onChange: (keys) => {
      selectedUserIds.value = keys.map(Number);
    },
  };
});

const assignmentUserRowSelection = computed(() => ({
  selectedRowKeys: selectedAssignmentUserIds.value,
  onChange: (keys) => {
    selectedAssignmentUserIds.value = keys.map(Number);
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

function formatAdminLogRow(item) {
  return {
    ...item,
    operateTypeText: logOperateTypeLabel(item.operateType),
    targetText: formatLogTarget(item),
    operateContentText: formatLogContent(item.operateContent, item),
    ipAddressText: formatIpAddress(item.ipAddress),
  };
}

function compareText(left, right) {
  return String(left || "").localeCompare(String(right || ""), "zh-CN");
}

function compareDate(left, right) {
  return new Date(left || 0).getTime() - new Date(right || 0).getTime();
}

function orgParentName(parentId) {
  return organizations.value.find((item) => item.id === parentId)?.orgName || "-";
}

function permissionParentName(parentId) {
  return permissions.value.find((item) => item.id === parentId)?.permName || "-";
}

function openLogPage() {
  router.push("/system/logs");
}

function handlePermissionTabChange(tabKey) {
  permissionTab.value = tabKey;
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

function handleAssignmentTableChange(pagination) {
  assignmentPagination.current = pagination.current;
  assignmentPagination.pageSize = pagination.pageSize;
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

function handleAssignmentQuery() {
  assignmentPagination.current = 1;
}

function resetAssignmentFilters() {
  assignmentFilters.keyword = "";
  assignmentFilters.orgId = undefined;
  assignmentPagination.current = 1;
}

function handleLogQuery() {
  logPagination.current = 1;
}

function resetLogFilters() {
  logFilters.operateUser = "";
  logFilters.operateType = undefined;
  logFilters.timeRange = [];
  logPagination.current = 1;
}

function syncAssignmentRoles() {
  const targetUsers = selectedAssignmentUsers.value;
  if (!targetUsers.length) {
    permissionAssignmentForm.roleIds = [];
    return;
  }

  if (targetUsers.length === 1) {
    permissionAssignmentForm.roleIds = [...(targetUsers[0].roleIds || [])];
    return;
  }

  const sharedRoleIds = targetUsers
    .slice(1)
    .reduce(
      (result, user) => result.filter((roleId) => (user.roleIds || []).includes(roleId)),
      [...(targetUsers[0].roleIds || [])]
    );

  permissionAssignmentForm.roleIds = sharedRoleIds;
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
  loading.userOptions = true;
  try {
    userOptions.value = await fetchAdminUsers();
  } finally {
    loading.userOptions = false;
  }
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

async function loadCurrentViewData() {
  error.value = "";
  try {
    if (activeView.value === "users") {
      const tasks = [loadUsers(), loadOrganizations()];
      if (canCreateUsers.value || canEditUsers.value || canAssignUserRoles.value) {
        tasks.push(loadRoles());
      }
      await Promise.all(tasks);
      return;
    }

    if (activeView.value === "organizations") {
      await Promise.all([loadOrganizations(), loadUserOptions()]);
      return;
    }

    if (activeView.value === "roles") {
      const tasks = [loadRoles()];
      if (canManageRoles.value) {
        tasks.push(loadPermissions());
      }
      await Promise.all(tasks);
      return;
    }

    if (activeView.value === "permissions") {
      if (permissionTab.value === "assignment" && canManagePermissionAssignments.value) {
        await Promise.all([loadPermissions(), loadRoles(), loadOrganizations(), loadUserOptions()]);
        return;
      }
      await loadPermissions();
      return;
    }

    if (activeView.value === "logs") {
      await loadLogs();
    }
  } catch (err) {
    error.value = err.message || "数据加载失败";
  }
}

async function refreshCurrentView() {
  await loadCurrentViewData();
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
    roleIds: canAssignUserRoles.value ? [...(user?.roleIds || [])] : [],
  };
}

async function submitUser() {
  error.value = "";
  try {
    await userFormRef.value?.validate();
    const payload = {
      username: userModal.form.username,
      realName: userModal.form.realName,
      phone: userModal.form.phone,
      email: userModal.form.email,
      orgId: Number(userModal.form.orgId),
    };

    if (canAssignUserRoles.value) {
      payload.roleIds = normalizeIds(userModal.form.roleIds);
    }

    if (userModal.mode === "create") {
      await createAdminUser(payload);
      message.success("用户创建成功，默认密码为 123456a，首次登录需修改");
    } else {
      await updateAdminUser(userModal.editId, payload);
      message.success("用户更新成功");
    }

    await refreshCurrentView();
  } catch (err) {
    error.value = err?.errorFields ? "表单校验未通过，请检查必填项后重试" : err.message;
  } finally {
    userModal.visible = false;
  }
}

function changeUserStatus(user) {
  const nextStatus = user.status === 1 ? 0 : 1;
  const nextLabel = nextStatus === 1 ? "启用" : "禁用";

  Modal.confirm({
    title: `确认${nextLabel}该用户？`,
    content: `${nextLabel}后会立即更新账号状态并写入操作日志。`,
    async onOk() {
      error.value = "";
      try {
        await setAdminUserStatus(user.id, nextStatus);
        message.success(`用户已${nextLabel}`);
        await refreshCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function batchChangeStatus(status) {
  const label = status === 1 ? "启用" : "禁用";
  if (!selectedUserIds.value.length) {
    message.warning("请先勾选用户");
    return;
  }

  Modal.confirm({
    title: `确认批量${label}所选用户？`,
    content: `本次将处理 ${selectedUserIds.value.length} 个账号，操作后立即生效。`,
    async onOk() {
      error.value = "";
      try {
        await batchSetAdminUserStatus(selectedUserIds.value, status);
        message.success(`批量${label}成功`);
        await refreshCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function resetSinglePassword(id) {
  Modal.confirm({
    title: "确认重置该用户密码？",
    content: "重置后将恢复为系统默认密码 123456a，并要求用户首次登录修改。",
    async onOk() {
      error.value = "";
      try {
        await resetAdminUserPassword(id);
        message.success("密码已重置为默认密码，用户需首次登录修改");
        await refreshCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function batchResetPassword() {
  if (!selectedUserIds.value.length) {
    message.warning("请先勾选用户");
    return;
  }

  Modal.confirm({
    title: "确认批量重置密码？",
    content: `本次将重置 ${selectedUserIds.value.length} 个账号的密码，并要求首次登录修改。`,
    async onOk() {
      error.value = "";
      try {
        await batchResetAdminUserPassword(selectedUserIds.value);
        message.success("批量密码重置成功，所选用户需首次登录修改");
        await refreshCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function removeUser(id) {
  Modal.confirm({
    title: "确认删除该用户？",
    content: "删除后会保留历史记录，但该账号将无法继续使用。",
    async onOk() {
      error.value = "";
      try {
        await deleteAdminUser(id);
        message.success("用户已删除");
        await refreshCurrentView();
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

    await refreshCurrentView();
  } catch (err) {
    error.value = err?.errorFields ? "表单校验未通过，请检查必填项后重试" : err.message;
  } finally {
    orgModal.visible = false;
  }
}

function removeOrganization(id) {
  Modal.confirm({
    title: "确认删除该组织？",
    content: "请先确认该组织没有关联用户和子组织，再执行删除。",
    async onOk() {
      error.value = "";
      try {
        await deleteOrganization(id);
        message.success("组织已删除");
        await refreshCurrentView();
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
      roleName: roleModal.form.roleName,
      roleDesc: roleModal.form.roleDesc,
      permissionIds: normalizeIds(roleModal.form.permissionIds),
    };

    if (roleModal.mode === "create") {
      await createRole(payload);
      message.success("角色创建成功");
    } else {
      await updateRole(roleModal.editId, payload);
      message.success("角色更新成功");
    }

    await refreshCurrentView();
  } catch (err) {
    error.value = err?.errorFields ? "表单校验未通过，请检查必填项后重试" : err.message;
  } finally {
    roleModal.visible = false;
  }
}

function removeRole(id) {
  Modal.confirm({
    title: "确认删除该角色？",
    content: "删除前请先确认该角色已解除与用户的关联。",
    async onOk() {
      error.value = "";
      try {
        await deleteRole(id);
        message.success("角色已删除");
        await refreshCurrentView();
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
      permName: permissionModal.form.permName,
      permCode: permissionModal.form.permCode,
      permType: Number(permissionModal.form.permType || 1),
      parentId: permissionModal.form.parentId ? Number(permissionModal.form.parentId) : null,
    };

    if (permissionModal.mode === "create") {
      await createPermission(payload);
      message.success("权限创建成功");
    } else {
      await updatePermission(permissionModal.editId, payload);
      message.success("权限更新成功");
    }

    await refreshCurrentView();
  } catch (err) {
    error.value = err?.errorFields ? "表单校验未通过，请检查必填项后重试" : err.message;
  } finally {
    permissionModal.visible = false;
  }
}

function removePermission(id) {
  Modal.confirm({
    title: "确认删除该权限？",
    content: "删除前请先确认该权限未被角色、用户或子权限关联。",
    async onOk() {
      error.value = "";
      try {
        await deletePermission(id);
        message.success("权限已删除");
        await refreshCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function submitPermissionAssignment() {
  if (!selectedAssignmentUsers.value.length) {
    message.warning("请先选择需要分配角色的用户");
    return;
  }

  const targetRoleIds = normalizeIds(permissionAssignmentForm.roleIds);
  const userCount = selectedAssignmentUsers.value.length;

  const executeSubmit = async () => {
    assignmentSubmitting.value = true;
    error.value = "";
    try {
      await Promise.all(
        selectedAssignmentUsers.value.map((user) =>
          updateAdminUser(user.id, {
            roleIds: targetRoleIds,
          })
        )
      );
      message.success(userCount > 1 ? "批量角色分配已生效" : "角色分配已生效");
      await refreshCurrentView();
    } catch (err) {
      error.value = err.message;
    } finally {
      assignmentSubmitting.value = false;
    }
  };

  if (userCount > 1) {
    Modal.confirm({
      title: "确认批量更新所选用户角色？",
      content: "保存后所选用户会统一采用当前勾选角色，生效权限将按角色自动汇总并立即生效。",
      onOk: executeSubmit,
    });
    return;
  }

  await executeSubmit();
}

function openCurrentModal() {
  if (activeView.value === "users") {
    openUserModal();
    return;
  }
  if (activeView.value === "organizations") {
    openOrgModal();
    return;
  }
  if (activeView.value === "roles") {
    openRoleModal();
    return;
  }
  if (activeView.value === "permissions" && permissionTab.value === "management") {
    openPermissionModal();
  }
}

watch(
  () => activeView.value,
  (view) => {
    if (view !== "permissions") {
      permissionTab.value = "management";
    }
  },
  { immediate: true }
);

watch(
  () => canManagePermissionAssignments.value,
  (canAssign) => {
    if (!canAssign && permissionTab.value === "assignment") {
      permissionTab.value = "management";
    }
  },
  { immediate: true }
);

watch(
  () => [activeView.value, permissionTab.value],
  () => {
    loadCurrentViewData();
  },
  { immediate: true }
);

watch(
  () => selectedAssignmentUsers.value.map((item) => `${item.id}:${(item.roleIds || []).join(",")}`).join("|"),
  () => {
    syncAssignmentRoles();
  },
  { immediate: true }
);
</script>
