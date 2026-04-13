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
            <div class="selection-panel">
              <a-checkbox-group v-model:value="state.form.permissionIds">
                <a-row>
                  <a-col v-for="item in permissionOptions" :key="item.value" :span="12">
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
