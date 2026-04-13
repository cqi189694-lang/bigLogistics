<template>
  <a-modal
    :open="state.visible"
    :title="state.mode === 'create' ? '新增用户' : '编辑用户'"
    width="880px"
    destroy-on-close
    @update:open="handleOpenChange"
    @ok="$emit('submit')"
  >
    <a-form ref="innerFormRef" layout="vertical" :model="state.form" :rules="rules">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="用户名" name="username">
            <a-input
              v-model:value="state.form.username"
              :disabled="state.mode === 'edit'"
              placeholder="请输入用户名"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="姓名" name="realName">
            <a-input v-model:value="state.form.realName" placeholder="请输入姓名" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="手机号" name="phone">
            <a-input v-model:value="state.form.phone" placeholder="请输入手机号" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="邮箱" name="email">
            <a-input v-model:value="state.form.email" placeholder="请输入邮箱" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="所属组织" name="orgId">
            <a-select v-model:value="state.form.orgId" placeholder="请选择所属组织" :options="organizationOptions" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="角色分配">
            <div class="selection-panel">
              <a-checkbox-group v-model:value="state.form.roleIds">
                <a-row>
                  <a-col v-for="item in roleOptions" :key="item.value" :span="24">
                    <a-checkbox :value="item.value">{{ item.label }}</a-checkbox>
                  </a-col>
                </a-row>
              </a-checkbox-group>
            </div>
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="直接权限">
            <div class="selection-panel">
              <a-checkbox-group v-model:value="state.form.directPermissionIds">
                <a-row>
                  <a-col v-for="item in permissionOptions" :key="item.value" :span="24">
                    <a-checkbox :value="item.value">{{ item.label }}</a-checkbox>
                  </a-col>
                </a-row>
              </a-checkbox-group>
            </div>
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </a-modal>
</template>

<script setup>
import { ref } from "vue";

defineProps({
  state: { type: Object, required: true },
  rules: { type: Object, default: () => ({}) },
  organizationOptions: { type: Array, default: () => [] },
  roleOptions: { type: Array, default: () => [] },
  permissionOptions: { type: Array, default: () => [] },
});

const emit = defineEmits(["submit", "close"]);
const innerFormRef = ref();

function handleOpenChange(open) {
  if (!open) {
    emit("close");
  }
}

defineExpose({
  validate() {
    return innerFormRef.value?.validate();
  },
});
</script>
