<template>
  <a-modal
    :open="state.visible"
    :title="state.mode === 'create' ? '新增角色' : '编辑角色'"
    width="720px"
    destroy-on-close
    @update:open="handleOpenChange"
    @ok="$emit('submit')"
  >
    <a-form ref="innerFormRef" layout="vertical" :model="state.form" :rules="rules">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="角色名称" name="roleName">
            <a-input v-model:value="state.form.roleName" placeholder="请输入角色名称" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="角色描述" name="roleDesc">
            <a-input v-model:value="state.form.roleDesc" placeholder="请输入角色描述" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="权限范围" name="permissionIds">
            <a-select
              v-model:value="state.form.permissionIds"
              mode="multiple"
              allow-clear
              placeholder="请选择角色权限"
              :options="permissionOptions"
            />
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
