<template>
  <a-config-provider :locale="zhCN">
  <div v-if="authLoading" class="app-loading">
    <a-spin size="large" tip="正在读取登录状态" />
  </div>

  <a-layout v-else-if="isAuthenticated" class="app-layout">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :breakpoint="'lg'"
      :collapsed-width="80"
      :width="272"
      collapsible
      theme="light"
      class="app-sider"
    >
      <div class="app-brand">
        <div class="app-brand__logo">信</div>
        <div v-if="!collapsed" class="app-brand__text">
          <strong>侧边导航栏</strong>
        </div>
      </div>

      <a-menu
        mode="inline"
        :selected-keys="[selectedKey]"
        :open-keys="openKeys"
        class="app-menu"
        @openChange="handleOpenChange"
        @click="handleMenuClick"
      >
        <a-sub-menu v-for="group in navTree" :key="group.key">
          <template #icon>
            <component :is="group.icon" />
          </template>
          <template #title>
            <span>{{ group.label }}</span>
          </template>

          <a-menu-item v-for="item in group.children" :key="item.to">
            {{ item.label }}
          </a-menu-item>
        </a-sub-menu>
      </a-menu>
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="app-header">
        <div class="app-header__main">
          <div class="app-header__eyebrow">医疗后勤管理系统</div>
        </div>

        <a-dropdown trigger="click">
          <button class="app-account-menu" type="button">
            <span class="app-account-menu__avatar">{{ accountInitial }}</span>
            <span class="app-account-menu__name">{{ accountName }}</span>
            <DownOutlined />
          </button>
          <template #overlay>
            <a-menu @click="handleAccountMenuClick">
              <a-menu-item key="profile">个人中心</a-menu-item>
              <a-menu-item key="password">修改密码</a-menu-item>
              <a-menu-divider />
              <a-menu-item key="logout">退出登录</a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
      </a-layout-header>

      <a-layout-content class="app-content">
        <RouterView />
      </a-layout-content>
    </a-layout>

    <a-modal
      v-model:open="passwordOpen"
      title="修改密码"
      width="460px"
      :closable="!mustChangePassword"
      :confirm-loading="passwordLoading"
      :keyboard="!mustChangePassword"
      :mask-closable="!mustChangePassword"
      :cancel-button-props="mustChangePassword ? { style: { display: 'none' } } : undefined"
      @ok="submitPasswordChange"
    >
      <a-alert
        v-if="mustChangePassword"
        type="warning"
        show-icon
        style="margin-bottom: 16px"
        message="当前账号仍在使用默认密码 123456a，请先修改密码后再继续操作。"
      />
      <a-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        layout="vertical"
      >
        <a-form-item label="原密码" name="oldPassword">
          <a-input-password v-model:value="passwordForm.oldPassword" placeholder="请输入原密码" />
        </a-form-item>
        <a-form-item label="新密码" name="newPassword">
          <a-input-password v-model:value="passwordForm.newPassword" placeholder="请输入新密码" />
        </a-form-item>
        <a-form-item label="确认新密码" name="confirmPassword">
          <a-input-password v-model:value="passwordForm.confirmPassword" placeholder="请再次输入新密码" />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-layout>

  <main v-else class="login-shell">
    <section class="login-card">
      <div>
        <div class="login-card__logo">信宜</div>
        <h1>医疗后勤管理系统</h1>
        <p>请输入账号密码进入系统。</p>
      </div>

      <a-alert
        v-if="loginError"
        :message="loginError"
        type="error"
        show-icon
        class="login-card__alert"
      />

      <a-form :model="loginForm" layout="vertical" @finish="handleLogin">
        <a-form-item
          label="账号"
          name="username"
          :rules="[{ required: true, message: '请输入账号' }]"
        >
          <a-input v-model:value="loginForm.username" placeholder="请输入账号" />
        </a-form-item>
        <a-form-item
          label="密码"
          name="password"
          :rules="[{ required: true, message: '请输入密码' }]"
        >
          <a-input-password v-model:value="loginForm.password" placeholder="请输入密码" />
        </a-form-item>
        <a-button type="primary" html-type="submit" block :loading="loginLoading">
          登录
        </a-button>
      </a-form>
    </section>
  </main>
  </a-config-provider>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch, watchEffect } from "vue";
import { useRouter, useRoute, RouterView } from "vue-router";
import { message } from "ant-design-vue";
import zhCN from "ant-design-vue/es/locale/zh_CN";
import {
  BarChartOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DownOutlined,
  HomeOutlined,
  ProfileOutlined,
  SettingOutlined,
} from "@ant-design/icons-vue";
import { navTree as baseNavTree } from "./config/navigation";
import { businessRoutePermissions } from "./config/businessPermissions";
import { masterDataRoutePermissions } from "./config/masterDataPermissions";
import { changePassword } from "./api/auth";
import { useAuth } from "./composables/useAuth";

const router = useRouter();
const route = useRoute();
const collapsed = ref(false);
const loginLoading = ref(false);
const loginError = ref("");
const passwordOpen = ref(false);
const passwordLoading = ref(false);
const passwordFormRef = ref();
const loginForm = reactive({
  username: "",
  password: "",
});
const passwordForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const {
  authLoading,
  currentUser,
  hasPermission,
  initAuth,
  isAuthenticated,
  signIn,
  signOut,
} = useAuth();

const iconMap = {
  home: HomeOutlined,
  system: SettingOutlined,
  "master-data": DatabaseOutlined,
  operations: ProfileOutlined,
  warehouse: DashboardOutlined,
  reports: BarChartOutlined,
};

const routePermissionMap = {
  "/system/users": "sys:user:view",
  "/system/organizations": ["sys:org:view", "sys:org:manage"],
  "/system/roles": ["sys:role:view", "sys:role:manage"],
  "/system/permissions": ["sys:permission:view", "sys:permission:assign"],
  "/system/logs": "sys:log:view",
  ...masterDataRoutePermissions,
  ...businessRoutePermissions,
  "/warehouse/overview": "sys:data:warehouse:wh01",
  "/warehouse/monthly-closing": "sys:data:warehouse:wh01",
  "/warehouse/audit": "sys:data:warehouse:wh01",
  "/warehouse/inventory-alerts": "sys:data:warehouse:wh01",
  "/reports/query": "sys:report:manage",
  "/reports/financial": "sys:report:manage",
  "/reports/inventory": "sys:report:manage",
  "/reports/template-designer": "sys:report:manage",
  "/reports/template-manager": "sys:report:manage",
  "/reports/operation-logs": "sys:report:manage",
};

const navTree = computed(() =>
  baseNavTree
    .map((group) => ({
      ...group,
      icon: iconMap[group.key],
      children: group.children.filter((item) => canAccessPath(item.to)),
    }))
    .filter((group) => group.children.length > 0)
);

const selectedKey = computed(() => route.path);
const pageTitle = computed(() => route.meta.title || "医疗后勤平台");
const currentSection = computed(() => route.meta.section || "home");
const accountName = computed(() => currentUser.value?.realName || currentUser.value?.username || "admin");
const accountInitial = computed(() => accountName.value.slice(0, 1).toUpperCase());
const mustChangePassword = computed(() => currentUser.value?.forceChangePassword === 1);
const passwordRules = {
  oldPassword: [{ required: true, message: "请输入原密码", trigger: "blur" }],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    {
      pattern: /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,20}$/,
      message: "新密码需为 8-20 位，并同时包含字母、数字和特殊字符",
      trigger: "blur",
    },
  ],
  confirmPassword: [
    { required: true, message: "请再次输入新密码", trigger: "blur" },
    {
      validator: (_, value) => {
        if (value !== passwordForm.newPassword) {
          return Promise.reject(new Error("两次输入的新密码不一致"));
        }
        return Promise.resolve();
      },
      trigger: "blur",
    },
  ],
};

const openKeys = ref([currentSection.value]);

onMounted(() => {
  initAuth();
});

watchEffect(() => {
  document.title = pageTitle.value
    ? `${pageTitle.value} - 医疗后勤管理系统`
    : "医疗后勤管理系统";
});

watch(
  () => route.meta.section,
  (value) => {
    if (!value) return;
    openKeys.value = [value];
  },
  { immediate: true }
);

watch(
  () => [isAuthenticated.value, route.path],
  ([loggedIn, path]) => {
    if (loggedIn && !canAccessPath(path)) {
      router.replace("/home/dashboard");
    }
  }
);

watch(
  mustChangePassword,
  (value) => {
    if (!value) return;
    resetPasswordForm();
    passwordOpen.value = true;
  },
  { immediate: true }
);

function canAccessPath(path) {
  const requirement = routePermissionMap[path];
  if (!requirement) return true;
  if (Array.isArray(requirement)) {
    return requirement.some((code) => hasPermission(code));
  }
  return hasPermission(requirement);
}

function handleOpenChange(keys) {
  openKeys.value = keys.slice(-1);
}

function handleMenuClick({ key }) {
  router.push(key);
}

async function handleLogin() {
  loginError.value = "";
  loginLoading.value = true;
  try {
    await signIn(loginForm);
    router.replace(route.path || "/home/dashboard");
  } catch (error) {
    loginError.value = error.message || "登录失败";
  } finally {
    loginLoading.value = false;
  }
}

async function handleLogout() {
  await signOut();
  router.replace("/home/dashboard");
}

async function handleAccountMenuClick({ key }) {
  if (key === "logout") {
    await handleLogout();
    return;
  }
  if (key === "profile") {
    router.push("/profile");
    return;
  }
  if (key === "password") {
    resetPasswordForm();
    passwordOpen.value = true;
  }
}

function resetPasswordForm() {
  passwordForm.oldPassword = "";
  passwordForm.newPassword = "";
  passwordForm.confirmPassword = "";
  passwordFormRef.value?.clearValidate?.();
}

async function submitPasswordChange() {
  await passwordFormRef.value?.validate();
  passwordLoading.value = true;
  try {
    await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    });
    await initAuth();
    message.success("密码修改成功");
    passwordOpen.value = false;
  } catch (error) {
    message.error(error.message || "密码修改失败");
  } finally {
    passwordLoading.value = false;
  }
}
</script>
