<template>
  <div>
    <a-card :bordered="false" class="page-card">
      <div class="page-toolbar">
        <div>
          <h2 class="page-title">业务作业工作台</h2>
        </div>
        <a-space v-if="hasActions" wrap>
          <a-button v-if="showRefresh" @click="$emit('refresh')">刷新全部</a-button>
          <slot name="actions" />
          <a-button v-if="showCreate" type="primary" @click="$emit('create')">{{ createLabel }}</a-button>
        </a-space>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { computed, useSlots } from "vue";

const props = defineProps({
  showRefresh: {
    type: Boolean,
    default: true,
  },
  showCreate: {
    type: Boolean,
    default: true,
  },
  createLabel: {
    type: String,
    default: "新增单据",
  },
});

const slots = useSlots();
const hasActions = computed(() => props.showRefresh || props.showCreate || Boolean(slots.actions));

defineEmits(["refresh", "create"]);
</script>
