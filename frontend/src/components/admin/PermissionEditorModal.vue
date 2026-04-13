<template>
  <a-modal
    :open="state.visible"
    :title="state.mode === 'create' ? '新增权限' : '编辑权限'"
    destroy-on-close
    @update:open="handleOpenChange"
    @ok="$emit('submit')"
  >
    <a-form ref="innerFormRef" layout="vertical" :model="state.form" :rules="rules">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="权限名称" name="permName">
            <a-input v-model:value="state.form.permName" placeholder="请输入权限名称" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="权限编码" name="permCode">
            <a-input v-model:value="state.form.permCode" placeholder="请输入权限编码" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="权限类型" name="permType">
            <a-select v-model:value="state.form.permType" :options="typeOptions" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="父级权限" name="parentId">
            <a-select
              v-model:value="state.form.parentId"
              allow-clear
              placeholder="请选择父级权限"
              :options="parentOptions"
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
  typeOptions: { type: Array, default: () => [] },
  parentOptions: { type: Array, default: () => [] },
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
