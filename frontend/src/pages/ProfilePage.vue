<template>
  <div class="profile-page">
    <aside class="profile-page__side">
      <section class="profile-card profile-card--user">
        <div :class="['profile-page__avatar', { 'has-image': avatarPreview }]">
          <img v-if="avatarPreview" :src="avatarPreview" alt="当前头像" />
          <span v-else>{{ accountInitial }}</span>
        </div>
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
          <h3>联系信息</h3>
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
        <section class="profile-section">
          <h3>头像信息</h3>
          <div class="profile-avatar-editor">
            <div :class="['profile-avatar-editor__preview', { 'has-image': avatarPreview }]">
              <img v-if="avatarPreview" :src="avatarPreview" alt="头像预览" />
              <span v-else>{{ accountInitial }}</span>
            </div>
            <div class="profile-avatar-editor__body">
              <h4>上传头像</h4>
              <p>支持 JPG、PNG、WebP 图片，保存前会自动裁剪为方形头像。</p>
              <input
                ref="avatarInputRef"
                class="profile-avatar-editor__input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                @change="handleAvatarFileChange"
              />
              <a-space>
                <a-button @click="triggerAvatarInput">选择图片</a-button>
                <a-button danger :disabled="!form.avatarUrl" @click="removeAvatar">移除头像</a-button>
              </a-space>
              <div v-if="avatarFileName" class="profile-avatar-editor__file">
                已选择：{{ avatarFileName }}
              </div>
            </div>
          </div>
          <div class="profile-actions">
            <a-button @click="resetAvatar">取消</a-button>
            <a-button type="primary" :loading="savingAvatar" @click="saveAvatar">保存头像</a-button>
          </div>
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
const savingAvatar = ref(false);
const avatarInputRef = ref(null);
const avatarFileName = ref("");
const editing = reactive({
  account: false,
  contact: false,
});
const form = reactive({
  realName: "",
  phone: "",
  email: "",
  avatarUrl: "",
});

const navItems = [
  { key: "basic", label: "基本信息" },
  { key: "security", label: "账号安全" },
  { key: "avatar", label: "头像信息" },
];

const accountName = computed(() => currentUser.value?.realName || currentUser.value?.username || "-");
const accountInitial = computed(() => accountName.value.slice(0, 1).toUpperCase());
const avatarPreview = computed(() => form.avatarUrl || "");
const roleText = computed(() => {
  const roles = currentUser.value?.roles || [];
  return roles.length ? roles.map((role) => role.name).join("、") : "未分配角色";
});

function syncForm() {
  form.realName = currentUser.value?.realName || "";
  form.phone = currentUser.value?.phone || "";
  form.email = currentUser.value?.email || "";
  form.avatarUrl = currentUser.value?.avatarUrl || "";
  avatarFileName.value = "";
  editing.account = false;
  editing.contact = false;
}

function resetForm() {
  syncForm();
}

function triggerAvatarInput() {
  avatarInputRef.value?.click();
}

function removeAvatar() {
  form.avatarUrl = "";
  avatarFileName.value = "";
}

function resetAvatar() {
  form.avatarUrl = currentUser.value?.avatarUrl || "";
  avatarFileName.value = "";
}

function profilePayload() {
  return {
    realName: form.realName,
    phone: form.phone,
    email: form.email,
    avatarUrl: form.avatarUrl,
  };
}

function validateProfileForm() {
  if (!form.realName.trim()) {
    message.warning("请输入登录名称");
    return false;
  }
  if (!/^1\d{10}$/.test(form.phone)) {
    message.warning("请输入合法手机号");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    message.warning("请输入合法邮箱");
    return false;
  }
  return true;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("图片读取失败"));
    };
    image.src = objectUrl;
  });
}

async function buildAvatarDataUrl(file) {
  const image = await loadImageFromFile(file);
  const size = 256;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前浏览器不支持头像处理");

  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
  const sourceX = (image.naturalWidth - sourceSize) / 2;
  const sourceY = (image.naturalHeight - sourceSize) / 2;
  canvas.width = size;
  canvas.height = size;
  context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.88);
}

async function handleAvatarFileChange(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    message.warning("仅支持 JPG、PNG、WebP 图片");
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    message.warning("头像图片不能超过 2MB");
    return;
  }

  try {
    form.avatarUrl = await buildAvatarDataUrl(file);
    avatarFileName.value = file.name;
    message.success("头像已载入，保存后生效");
  } catch (error) {
    message.error(error.message || "头像处理失败");
  }
}

async function saveProfile() {
  if (!validateProfileForm()) return;

  saving.value = true;
  try {
    const user = await updateProfile(profilePayload());
    setCurrentUser(user);
    syncForm();
    message.success("个人信息已更新");
  } catch (error) {
    message.error(error.message || "保存失败");
  } finally {
    saving.value = false;
  }
}

async function saveAvatar() {
  if (!validateProfileForm()) return;

  savingAvatar.value = true;
  try {
    const user = await updateProfile(profilePayload());
    setCurrentUser(user);
    syncForm();
    message.success("头像信息已更新");
  } catch (error) {
    message.error(error.message || "头像保存失败");
  } finally {
    savingAvatar.value = false;
  }
}

watch(currentUser, syncForm);
onMounted(syncForm);
</script>
