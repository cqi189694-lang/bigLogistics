<template>
  <div class="profile-page">
    <aside class="profile-page__side">
      <section class="profile-card profile-card--user">
        <div class="profile-page__avatar">{{ accountInitial }}</div>
        <div class="profile-page__role">{{ roleText }}</div>
        <h2>您好，{{ accountName }}</h2>
      </section>

      <section class="profile-card profile-page__nav">
        <button
          v-for="item in navItems"
          :key="item.key"
          type="button"
          :class="{ 'is-active': activeTab === item.key }"
          @click="activeTab = item.key"
        >
          {{ item.label }}
        </button>
      </section>
    </aside>

    <main class="profile-card profile-page__main">
      <template v-if="activeTab === 'basic'">
        <section class="profile-section">
          <h3>账号信息</h3>
          <div class="profile-field-row">
            <span class="profile-field-row__label"><i>*</i> 登录账户：</span>
            <a-input :value="currentUser?.username" disabled />
          </div>
          <div class="profile-field-row">
            <span class="profile-field-row__label"><i>*</i> 登录名称：</span>
            <a-input v-model:value="form.realName" :disabled="!editing.account" />
            <a-button type="link" @click="editing.account = true">编辑</a-button>
          </div>
        </section>

        <a-divider />

        <section class="profile-section">
          <h3>账号信息</h3>
          <div class="profile-field-row">
            <span class="profile-field-row__label">邮箱：</span>
            <a-input v-model:value="form.email" :disabled="!editing.contact" />
            <a-button type="link" @click="editing.contact = true">编辑</a-button>
          </div>
          <div class="profile-field-row">
            <span class="profile-field-row__label">手机号：</span>
            <a-input v-model:value="form.phone" :disabled="!editing.contact" />
            <a-button type="link" @click="editing.contact = true">编辑</a-button>
          </div>
          <div class="profile-actions">
            <a-button @click="resetForm">取消</a-button>
            <a-button type="primary" :loading="saving" @click="saveProfile">确认</a-button>
          </div>
        </section>
      </template>

      <template v-else-if="activeTab === 'security'">
        <section class="profile-section profile-section--empty">
          <h3>账号安全</h3>
          <p>密码修改请从右上角账户菜单进入。</p>
        </section>
      </template>

      <template v-else>
        <section class="profile-section profile-section--empty">
          <h3>头像信息</h3>
          <p>头像上传能力待接入。</p>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";
import { updateProfile } from "../api/auth";
import { useAuth } from "../composables/useAuth";

const { currentUser, setCurrentUser } = useAuth();

const activeTab = ref("basic");
const saving = ref(false);
const editing = reactive({
  account: false,
  contact: false,
});
const form = reactive({
  realName: "",
  phone: "",
  email: "",
});

const navItems = [
  { key: "basic", label: "基本信息" },
  { key: "security", label: "账号安全" },
  { key: "avatar", label: "头像信息" },
];

const accountName = computed(() => currentUser.value?.realName || currentUser.value?.username || "-");
const accountInitial = computed(() => accountName.value.slice(0, 1).toUpperCase());
const roleText = computed(() => {
  const roles = currentUser.value?.roles || [];
  return roles.length ? roles.map((role) => role.name).join("、") : "未分配角色";
});

function syncForm() {
  form.realName = currentUser.value?.realName || "";
  form.phone = currentUser.value?.phone || "";
  form.email = currentUser.value?.email || "";
  editing.account = false;
  editing.contact = false;
}

function resetForm() {
  syncForm();
}

async function saveProfile() {
  if (!form.realName.trim()) {
    message.warning("请输入登录名称");
    return;
  }
  if (!/^1\d{10}$/.test(form.phone)) {
    message.warning("请输入合法手机号");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    message.warning("请输入合法邮箱");
    return;
  }

  saving.value = true;
  try {
    const user = await updateProfile({
      realName: form.realName,
      phone: form.phone,
      email: form.email,
    });
    setCurrentUser(user);
    syncForm();
    message.success("个人信息已更新");
  } catch (error) {
    message.error(error.message || "保存失败");
  } finally {
    saving.value = false;
  }
}

watch(currentUser, syncForm);
onMounted(syncForm);
</script>
