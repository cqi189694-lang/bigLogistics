<template>
  <a-card :bordered="false" class="page-card" title="报表分类导航">
    <a-menu
      mode="inline"
      :selected-keys="[selectedKey]"
      :open-keys="openKeys"
      @openChange="handleOpenChange"
      @select="handleSelect"
    >
      <a-sub-menu v-for="group in groups" :key="group.key">
        <template #title>{{ group.label }}</template>
        <a-menu-item v-for="item in group.children" :key="item.value">
          {{ item.label }}
        </a-menu-item>
      </a-sub-menu>
    </a-menu>
  </a-card>
</template>

<script setup>
const props = defineProps({
  groups: {
    type: Array,
    default: () => [],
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

function handleOpenChange(keys) {
  emit("update:openKeys", keys);
}

function handleSelect({ key }) {
  emit("select", key);
}
</script>
