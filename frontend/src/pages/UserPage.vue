<template>
  <div class="panel">
    <div class="panel-head">
      <div>
        <h2>System Administration</h2>
        <p class="muted">用户、组织、角色、权限与操作日志联动管理</p>
      </div>
      <div class="stats-row">
        <div class="stat-pill">Users {{ overview.stats.userCount }}</div>
        <div class="stat-pill">Orgs {{ overview.stats.orgCount }}</div>
        <div class="stat-pill">Roles {{ overview.stats.roleCount }}</div>
        <div class="stat-pill">Perms {{ overview.stats.permissionCount }}</div>
      </div>
    </div>

    <div class="tabbar">
      <button
        v-for="item in tabs"
        :key="item.key"
        :class="['tab-btn', activeTab === item.key ? 'active' : '']"
        @click="activeTab = item.key"
      >
        {{ item.label }}
      </button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <section v-if="activeTab === 'users'">
      <div class="toolbar wrap">
        <input v-model.trim="userFilters.keyword" placeholder="用户名/姓名/手机号/邮箱/组织" />
        <select v-model="userFilters.orgId">
          <option value="">全部组织</option>
          <option v-for="org in organizations" :key="org.id" :value="org.id">{{ org.orgName }}</option>
        </select>
        <select v-model="userFilters.status">
          <option value="">全部状态</option>
          <option :value="1">启用</option>
          <option :value="0">禁用</option>
        </select>
        <button class="btn" @click="loadUsers">查询</button>
        <button class="btn primary" @click="openUserModal()">新增用户</button>
        <button class="btn" :disabled="selectedUserIds.length === 0" @click="batchChangeStatus(1)">批量启用</button>
        <button class="btn" :disabled="selectedUserIds.length === 0" @click="batchChangeStatus(0)">批量禁用</button>
        <button class="btn" :disabled="selectedUserIds.length === 0" @click="batchResetPassword">批量重置密码</button>
      </div>

      <table class="table">
        <thead>
          <tr>
            <th><input type="checkbox" :checked="allUsersChecked" @change="toggleAllUsers($event)" /></th>
            <th>用户名</th>
            <th>姓名</th>
            <th>手机号</th>
            <th>邮箱</th>
            <th>组织</th>
            <th>角色</th>
            <th>状态</th>
            <th>强制改密</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>
              <input
                type="checkbox"
                :checked="selectedUserIds.includes(user.id)"
                @change="toggleUserSelection(user.id, $event)"
              />
            </td>
            <td>{{ user.username }}</td>
            <td>{{ user.realName }}</td>
            <td>{{ user.phone || "-" }}</td>
            <td>{{ user.email || "-" }}</td>
            <td>{{ user.orgName }}</td>
            <td>{{ user.roleNames.join(", ") || "-" }}</td>
            <td><span :class="['status', user.status === 1 ? 'on' : 'off']">{{ user.status === 1 ? "启用" : "禁用" }}</span></td>
            <td>{{ user.forceChangePassword === 1 ? "是" : "否" }}</td>
            <td class="action-group">
              <button class="btn tiny" @click="openUserModal(user)">编辑</button>
              <button class="btn tiny" @click="changeUserStatus(user)">
                {{ user.status === 1 ? "禁用" : "启用" }}
              </button>
              <button class="btn tiny" @click="resetSinglePassword(user.id)">重置密码</button>
              <button class="btn tiny danger" @click="removeUser(user.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else-if="activeTab === 'organizations'">
      <div class="admin-grid">
        <div class="side-tree">
          <div class="toolbar wrap">
            <input v-model.trim="orgFilters.keyword" placeholder="组织名称/编码" />
            <button class="btn" @click="loadOrganizations">查询</button>
            <button class="btn primary" @click="openOrgModal()">新增组织</button>
          </div>
          <div class="tree-card">
            <div
              v-for="node in flattenedOrgTree"
              :key="node.id"
              :class="['tree-row', selectedOrgId === node.id ? 'selected' : '']"
              :style="{ paddingLeft: `${node.level * 18 + 12}px` }"
              @click="selectedOrgId = node.id"
            >
              {{ node.orgName }} <span class="muted">({{ node.orgCode }})</span>
            </div>
          </div>
        </div>

        <div>
          <table class="table">
            <thead>
              <tr>
                <th>编码</th>
                <th>名称</th>
                <th>父级</th>
                <th>负责人</th>
                <th>联系方式</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="org in filteredOrganizations" :key="org.id">
                <td>{{ org.orgCode }}</td>
                <td>{{ org.orgName }}</td>
                <td>{{ orgParentName(org.parentId) }}</td>
                <td>{{ org.leaderName || "-" }}</td>
                <td>{{ org.contact || "-" }}</td>
                <td class="action-group">
                  <button class="btn tiny" @click="openOrgModal(org)">编辑</button>
                  <button class="btn tiny danger" @click="removeOrganization(org.id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section v-else-if="activeTab === 'roles'">
      <div class="toolbar wrap">
        <input v-model.trim="roleFilters.keyword" placeholder="角色名称/描述" />
        <button class="btn" @click="loadRoles">查询</button>
        <button class="btn primary" @click="openRoleModal()">新增角色</button>
      </div>

      <table class="table">
        <thead>
          <tr>
            <th>角色名称</th>
            <th>描述</th>
            <th>权限范围</th>
            <th>关联用户数</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="role in filteredRoles" :key="role.id">
            <td>{{ role.roleName }}</td>
            <td>{{ role.roleDesc || "-" }}</td>
            <td>{{ role.permissionNames.join(", ") || "-" }}</td>
            <td>{{ role.boundUserCount }}</td>
            <td class="action-group">
              <button class="btn tiny" @click="openRoleModal(role)">编辑</button>
              <button class="btn tiny danger" @click="removeRole(role.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else-if="activeTab === 'permissions'">
      <div class="toolbar wrap">
        <input v-model.trim="permissionFilters.keyword" placeholder="权限名称/编码" />
        <button class="btn" @click="loadPermissions">查询</button>
        <button class="btn primary" @click="openPermissionModal()">新增权限</button>
      </div>

      <table class="table">
        <thead>
          <tr>
            <th>权限名称</th>
            <th>权限编码</th>
            <th>类型</th>
            <th>父级权限</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="permission in filteredPermissions" :key="permission.id">
            <td>{{ permission.permName }}</td>
            <td>{{ permission.permCode }}</td>
            <td>{{ permission.permType === 1 ? "功能权限" : "数据权限" }}</td>
            <td>{{ permissionParentName(permission.parentId) }}</td>
            <td class="action-group">
              <button class="btn tiny" @click="openPermissionModal(permission)">编辑</button>
              <button class="btn tiny danger" @click="removePermission(permission.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else>
      <div class="toolbar wrap">
        <button class="btn" @click="loadLogs">刷新日志</button>
      </div>

      <table class="table">
        <thead>
          <tr>
            <th>操作人</th>
            <th>操作类型</th>
            <th>对象</th>
            <th>内容</th>
            <th>IP</th>
            <th>时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ log.operateUser }}</td>
            <td>{{ log.operateType }}</td>
            <td>{{ log.targetType }} {{ log.targetId || "" }}</td>
            <td>{{ log.operateContent }}</td>
            <td>{{ log.ipAddress }}</td>
            <td>{{ log.operateTime }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>

  <div v-if="userModal.visible" class="modal-mask" @click.self="userModal.visible = false">
    <div class="modal-card wide-card">
      <h3>{{ userModal.mode === "create" ? "新增用户" : "编辑用户" }}</h3>
      <form @submit.prevent="submitUser">
        <div class="form-grid">
          <label>
            用户名 *
            <input v-model.trim="userModal.form.username" :disabled="userModal.mode === 'edit'" required />
          </label>
          <label>
            姓名 *
            <input v-model.trim="userModal.form.realName" required />
          </label>
          <label>
            手机号
            <input v-model.trim="userModal.form.phone" />
          </label>
          <label>
            邮箱
            <input v-model.trim="userModal.form.email" />
          </label>
          <label>
            所属组织 *
            <select v-model="userModal.form.orgId" required>
              <option value="">请选择组织</option>
              <option v-for="org in organizations" :key="org.id" :value="org.id">{{ org.orgName }}</option>
            </select>
          </label>
        </div>

        <div class="multi-picker">
          <div>
            <h4>角色分配</h4>
            <label v-for="role in roles" :key="role.id" class="check-row">
              <input v-model="userModal.form.roleIds" type="checkbox" :value="role.id" />
              <span>{{ role.roleName }}</span>
            </label>
          </div>
          <div>
            <h4>直接权限</h4>
            <label v-for="permission in permissions" :key="permission.id" class="check-row">
              <input v-model="userModal.form.directPermissionIds" type="checkbox" :value="permission.id" />
              <span>{{ permission.permName }}</span>
            </label>
          </div>
        </div>

        <div class="actions">
          <button type="button" class="btn" @click="userModal.visible = false">取消</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>
    </div>
  </div>

  <div v-if="orgModal.visible" class="modal-mask" @click.self="orgModal.visible = false">
    <div class="modal-card">
      <h3>{{ orgModal.mode === "create" ? "新增组织" : "编辑组织" }}</h3>
      <form @submit.prevent="submitOrganization">
        <div class="form-grid">
          <label>
            组织编码 *
            <input v-model.trim="orgModal.form.orgCode" required />
          </label>
          <label>
            组织名称 *
            <input v-model.trim="orgModal.form.orgName" required />
          </label>
          <label>
            父级组织
            <select v-model="orgModal.form.parentId">
              <option value="">无</option>
              <option
                v-for="org in organizations.filter((item) => item.id !== orgModal.editId)"
                :key="org.id"
                :value="org.id"
              >
                {{ org.orgName }}
              </option>
            </select>
          </label>
          <label>
            负责人
            <select v-model="orgModal.form.leaderId">
              <option value="">无</option>
              <option v-for="user in enabledUsers" :key="user.id" :value="user.id">{{ user.realName }}</option>
            </select>
          </label>
          <label>
            联系方式
            <input v-model.trim="orgModal.form.contact" />
          </label>
        </div>
        <div class="actions">
          <button type="button" class="btn" @click="orgModal.visible = false">取消</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>
    </div>
  </div>

  <div v-if="roleModal.visible" class="modal-mask" @click.self="roleModal.visible = false">
    <div class="modal-card wide-card">
      <h3>{{ roleModal.mode === "create" ? "新增角色" : "编辑角色" }}</h3>
      <form @submit.prevent="submitRole">
        <div class="form-grid">
          <label>
            角色名称 *
            <input v-model.trim="roleModal.form.roleName" required />
          </label>
          <label>
            角色描述
            <input v-model.trim="roleModal.form.roleDesc" />
          </label>
        </div>
        <div class="multi-picker single-column">
          <div>
            <h4>权限范围</h4>
            <label v-for="permission in permissions" :key="permission.id" class="check-row">
              <input v-model="roleModal.form.permissionIds" type="checkbox" :value="permission.id" />
              <span>{{ permission.permName }} / {{ permission.permCode }}</span>
            </label>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="btn" @click="roleModal.visible = false">取消</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>
    </div>
  </div>

  <div v-if="permissionModal.visible" class="modal-mask" @click.self="permissionModal.visible = false">
    <div class="modal-card">
      <h3>{{ permissionModal.mode === "create" ? "新增权限" : "编辑权限" }}</h3>
      <form @submit.prevent="submitPermission">
        <div class="form-grid">
          <label>
            权限名称 *
            <input v-model.trim="permissionModal.form.permName" required />
          </label>
          <label>
            权限编码 *
            <input v-model.trim="permissionModal.form.permCode" required />
          </label>
          <label>
            权限类型
            <select v-model="permissionModal.form.permType">
              <option :value="1">功能权限</option>
              <option :value="2">数据权限</option>
            </select>
          </label>
          <label>
            父级权限
            <select v-model="permissionModal.form.parentId">
              <option value="">无</option>
              <option
                v-for="permission in permissions.filter((item) => item.id !== permissionModal.editId)"
                :key="permission.id"
                :value="permission.id"
              >
                {{ permission.permName }}
              </option>
            </select>
          </label>
        </div>
        <div class="actions">
          <button type="button" class="btn" @click="permissionModal.visible = false">取消</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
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

const tabs = [
  { key: "users", label: "用户管理" },
  { key: "organizations", label: "组织管理" },
  { key: "roles", label: "角色管理" },
  { key: "permissions", label: "权限管理" },
  { key: "logs", label: "操作日志" },
];

const activeTab = ref("users");
const error = ref("");
const overview = reactive({
  stats: { userCount: 0, orgCount: 0, roleCount: 0, permissionCount: 0 },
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

const userFilters = reactive({ keyword: "", orgId: "", status: "" });
const orgFilters = reactive({ keyword: "" });
const roleFilters = reactive({ keyword: "" });
const permissionFilters = reactive({ keyword: "" });

const userModal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {
    username: "",
    realName: "",
    phone: "",
    email: "",
    orgId: "",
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
    parentId: "",
    leaderId: "",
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
    parentId: "",
  },
});

const allUsersChecked = computed(
  () => users.value.length > 0 && selectedUserIds.value.length === users.value.length
);

const enabledUsers = computed(() => userOptions.value.filter((item) => item.status === 1));

const flattenedOrgTree = computed(() => {
  const rows = [];
  const walk = (items, level = 0) => {
    for (const item of items) {
      rows.push({ ...item, level });
      if (item.children?.length) walk(item.children, level + 1);
    }
  };
  walk(orgTree.value);
  return rows;
});

const filteredOrganizations = computed(() => {
  const keyword = orgFilters.keyword.trim().toLowerCase();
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
  return rows;
});

const filteredRoles = computed(() => {
  const keyword = roleFilters.keyword.trim().toLowerCase();
  if (!keyword) return roles.value;
  return roles.value.filter((item) =>
    [item.roleName, item.roleDesc].join(" ").toLowerCase().includes(keyword)
  );
});

const filteredPermissions = computed(() => {
  const keyword = permissionFilters.keyword.trim().toLowerCase();
  if (!keyword) return permissions.value;
  return permissions.value.filter((item) =>
    [item.permName, item.permCode].join(" ").toLowerCase().includes(keyword)
  );
});

function orgParentName(parentId) {
  return organizations.value.find((item) => item.id === parentId)?.orgName || "-";
}

function permissionParentName(parentId) {
  return permissions.value.find((item) => item.id === parentId)?.permName || "-";
}

function normalizeIds(values) {
  return (values || []).map(Number);
}

async function loadOverview() {
  const data = await fetchAdminOverview();
  overview.stats = data.stats;
}

async function loadUsers() {
  users.value = await fetchAdminUsers({
    keyword: userFilters.keyword,
    orgId: userFilters.orgId,
    status: userFilters.status,
  });
  selectedUserIds.value = [];
}

async function loadUserOptions() {
  userOptions.value = await fetchAdminUsers();
}

async function loadOrganizations() {
  organizations.value = await fetchOrganizations();
  orgTree.value = await fetchOrganizationTree();
}

async function loadRoles() {
  roles.value = await fetchRoles();
}

async function loadPermissions() {
  permissions.value = await fetchPermissions();
}

async function loadLogs() {
  logs.value = await fetchAdminLogs();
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

function toggleUserSelection(id, event) {
  if (event.target.checked) {
    selectedUserIds.value = [...selectedUserIds.value, id];
  } else {
    selectedUserIds.value = selectedUserIds.value.filter((item) => item !== id);
  }
}

function toggleAllUsers(event) {
  selectedUserIds.value = event.target.checked ? users.value.map((item) => item.id) : [];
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
    orgId: user?.orgId || "",
    roleIds: [...(user?.roleIds || [])],
    directPermissionIds: [...(user?.directPermissionIds || [])],
  };
}

async function submitUser() {
  error.value = "";
  try {
    const payload = {
      ...userModal.form,
      orgId: Number(userModal.form.orgId),
      roleIds: normalizeIds(userModal.form.roleIds),
      directPermissionIds: normalizeIds(userModal.form.directPermissionIds),
    };

    if (userModal.mode === "create") {
      await createAdminUser(payload);
    } else {
      await updateAdminUser(userModal.editId, payload);
    }
    userModal.visible = false;
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function changeUserStatus(user) {
  error.value = "";
  try {
    await setAdminUserStatus(user.id, user.status === 1 ? 0 : 1);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function batchChangeStatus(status) {
  error.value = "";
  try {
    await batchSetAdminUserStatus(selectedUserIds.value, status);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function resetSinglePassword(id) {
  error.value = "";
  try {
    const result = await resetAdminUserPassword(id);
    window.alert(`默认密码已重置为 ${result.defaultPassword}`);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function batchResetPassword() {
  error.value = "";
  try {
    const result = await batchResetAdminUserPassword(selectedUserIds.value);
    window.alert(`已批量重置密码，默认密码 ${result.defaultPassword}`);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeUser(id) {
  if (!window.confirm("删除后将保留历史数据，确认继续？")) return;
  error.value = "";
  try {
    await deleteAdminUser(id);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

function openOrgModal(org = null) {
  orgModal.visible = true;
  orgModal.mode = org ? "edit" : "create";
  orgModal.editId = org?.id || null;
  orgModal.form = {
    orgCode: org?.orgCode || "",
    orgName: org?.orgName || "",
    parentId: org?.parentId || "",
    leaderId: org?.leaderId || "",
    contact: org?.contact || "",
  };
}

async function submitOrganization() {
  error.value = "";
  try {
    const payload = {
      ...orgModal.form,
      parentId: orgModal.form.parentId ? Number(orgModal.form.parentId) : null,
      leaderId: orgModal.form.leaderId ? Number(orgModal.form.leaderId) : null,
    };
    if (orgModal.mode === "create") {
      await createOrganization(payload);
    } else {
      await updateOrganization(orgModal.editId, payload);
    }
    orgModal.visible = false;
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeOrganization(id) {
  if (!window.confirm("确认删除该组织？")) return;
  error.value = "";
  try {
    await deleteOrganization(id);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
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
    const payload = {
      ...roleModal.form,
      permissionIds: normalizeIds(roleModal.form.permissionIds),
    };
    if (roleModal.mode === "create") {
      await createRole(payload);
    } else {
      await updateRole(roleModal.editId, payload);
    }
    roleModal.visible = false;
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeRole(id) {
  if (!window.confirm("确认删除该角色？")) return;
  error.value = "";
  try {
    await deleteRole(id);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

function openPermissionModal(permission = null) {
  permissionModal.visible = true;
  permissionModal.mode = permission ? "edit" : "create";
  permissionModal.editId = permission?.id || null;
  permissionModal.form = {
    permName: permission?.permName || "",
    permCode: permission?.permCode || "",
    permType: permission?.permType || 1,
    parentId: permission?.parentId || "",
  };
}

async function submitPermission() {
  error.value = "";
  try {
    const payload = {
      ...permissionModal.form,
      parentId: permissionModal.form.parentId ? Number(permissionModal.form.parentId) : null,
      permType: Number(permissionModal.form.permType),
    };
    if (permissionModal.mode === "create") {
      await createPermission(payload);
    } else {
      await updatePermission(permissionModal.editId, payload);
    }
    permissionModal.visible = false;
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function removePermission(id) {
  if (!window.confirm("确认删除该权限？")) return;
  error.value = "";
  try {
    await deletePermission(id);
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadAll);
</script>
