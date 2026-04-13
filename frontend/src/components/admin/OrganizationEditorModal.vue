<template>
  <a-modal
    :open="state.visible"
    :title="state.mode === 'create' ? '新增组织' : '编辑组织'"
    destroy-on-close
    @update:open="handleOpenChange"
    @ok="$emit('submit')"
  >
    <a-form ref="innerFormRef" layout="vertical" :model="state.form" :rules="rules">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="组织编码" name="orgCode">
            <a-input v-model:value="state.form.orgCode" placeholder="请输入组织编码" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="组织名称" name="orgName">
            <a-input v-model:value="state.form.orgName" placeholder="请输入组织名称" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="父级组织" name="parentId">
            <a-select
              v-model:value="state.form.parentId"
              allow-clear
              placeholder="请选择父级组织"
              :options="parentOptions"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="负责人" name="leaderId">
            <a-select
              v-model:value="state.form.leaderId"
              allow-clear
              placeholder="请选择负责人"
              :options="leaderOptions"
            />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="联系方式" name="contact">
            <a-input v-model:value="state.form.contact" placeholder="请输入联系方式" />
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
  parentOptions: { type: Array, default: () => [] },
  leaderOptions: { type: Array, default: () => [] },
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
