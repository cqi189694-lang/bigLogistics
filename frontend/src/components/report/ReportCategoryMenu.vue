<template>
  <a-card :bordered="false" class="page-card" :title="resolvedTitle">
    <a-menu
      mode="inline"
      :selected-keys="[selectedKey]"
      :open-keys="singleGroup ? [] : openKeys"
      @openChange="singleGroup ? undefined : handleOpenChange"
      @select="handleSelect"
    >
      <template v-if="singleGroup">
        <a-menu-item v-for="item in groups[0]?.children || []" :key="item.value">
          {{ item.label }}
        </a-menu-item>
      </template>
      <template v-else>
        <a-sub-menu v-for="group in groups" :key="group.key">
          <template #title>{{ group.label }}</template>
          <a-menu-item v-for="item in group.children" :key="item.value">
            {{ item.label }}
          </a-menu-item>
        </a-sub-menu>
      </template>
    </a-menu>
  </a-card>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  groups: {
    type: Array,
    default: () => [],
  },
  title: {
    type: String,
    default: "",
  },
  selectedKey: {
    type: String,
    default: "",
  },
  openKeys: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(["update:openKeys", "select"]);
const singleGroup = computed(() => props.groups.length === 1);
const resolvedTitle = computed(() => {
  if (props.title) return props.title;
  if (singleGroup.value) return props.groups[0]?.label || "报表列表";
  return "报表分类导航";
});

function handleOpenChange(keys) {
  emit("update:openKeys", keys);
}

function handleSelect({ key }) {
  emit("select", key);
}
</script>
