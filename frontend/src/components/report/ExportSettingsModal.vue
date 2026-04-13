<template>
  <a-modal :open="open" title="导出设置" @update:open="$emit('update:open', $event)" @ok="$emit('confirm')">
    <a-form layout="vertical">
      <a-form-item label="导出格式">
        <a-radio-group v-model:value="state.format">
          <a-radio value="excel">Excel</a-radio>
          <a-radio value="pdf">PDF</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="导出范围">
        <a-radio-group v-model:value="state.scope">
          <a-radio value="all">全部数据</a-radio>
          <a-radio value="current">当前页</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup>
defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  state: {
    type: Object,
    required: true,
  },
});

defineEmits(["update:open", "confirm"]);
</script>
