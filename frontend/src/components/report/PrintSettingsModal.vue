<template>
  <a-modal :open="open" title="打印设置" @update:open="$emit('update:open', $event)" @ok="$emit('confirm')">
    <a-form layout="vertical">
      <a-form-item label="模板选择">
        <a-select
          v-model:value="state.templateId"
          allow-clear
          placeholder="请选择打印模板"
          :options="templateOptions"
        />
      </a-form-item>
      <a-form-item label="纸张方向">
        <a-radio-group v-model:value="state.orientation">
          <a-radio value="portrait">纵向</a-radio>
          <a-radio value="landscape">横向</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="纸张大小">
        <a-select
          v-model:value="state.paperSize"
          :options="paperSizeOptions"
        />
      </a-form-item>
      <a-form-item label="页边距">
        <a-select
          v-model:value="state.margin"
          :options="marginOptions"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup>
const paperSizeOptions = [
  { label: "A4", value: "A4" },
  { label: "A5", value: "A5" },
  { label: "A3", value: "A3" },
];

const marginOptions = [
  { label: "窄边距", value: "narrow" },
  { label: "标准", value: "normal" },
  { label: "宽边距", value: "wide" },
];

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  state: {
    type: Object,
    required: true,
  },
  templateOptions: {
    type: Array,
    default: () => [],
  },
});

defineEmits(["update:open", "confirm"]);
</script>
