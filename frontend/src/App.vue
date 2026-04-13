<template>
  <a-layout class="app-layout">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :breakpoint="'lg'"
      :collapsed-width="80"
      :width="272"
      collapsible
      theme="light"
      class="app-sider"
    >
      <div class="app-brand">
        <div class="app-brand__logo">信宜</div>
        <div v-if="!collapsed" class="app-brand__text">
          <strong>侧边导航栏</strong>
        </div>
      </div>

      <a-menu
        mode="inline"
        :selected-keys="[selectedKey]"
        :open-keys="openKeys"
        class="app-menu"
        @openChange="handleOpenChange"
        @click="handleMenuClick"
      >
        <a-sub-menu v-for="group in navTree" :key="group.key">
          <template #icon>
            <component :is="group.icon" />
          </template>
          <template #title>
            <span>{{ group.label }}</span>
          </template>

          <a-menu-item v-for="item in group.children" :key="item.to">
            <div class="app-menu__item">
              <span>{{ item.label }}</span>
              <small v-if="!collapsed">{{ item.description }}</small>
            </div>
          </a-menu-item>
        </a-sub-menu>
      </a-menu>
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="app-header">
        <div>
          <div class="app-header__eyebrow">医疗后勤管理系统</div>
   
        </div>
      </a-layout-header>

      <a-layout-content class="app-content">
        <RouterView />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRouter, useRoute, RouterView } from "vue-router";
import {
  BarChartOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  HomeOutlined,
  ProfileOutlined,
  SettingOutlined,
} from "@ant-design/icons-vue";
import { navTree as baseNavTree } from "./config/navigation";

const router = useRouter();
const route = useRoute();
const collapsed = ref(false);

const iconMap = {
  home: HomeOutlined,
  system: SettingOutlined,
  "master-data": DatabaseOutlined,
  operations: ProfileOutlined,
  warehouse: DashboardOutlined,
  reports: BarChartOutlined,
};

const navTree = baseNavTree.map((group) => ({
  ...group,
  icon: iconMap[group.key],
}));

const selectedKey = computed(() => route.path);
const pageTitle = computed(() => route.meta.title || "医院后勤平台");
const pageSubtitle = computed(
  () => route.meta.subtitle || "围绕采购、库存、报表与审批构建统一工作台"
);

const currentSection = computed(() => route.meta.section || "home");

const openKeys = ref([currentSection.value]);

watch(
  () => route.meta.section,
  (value) => {
    if (!value) return;
    openKeys.value = [value];
  },
  { immediate: true }
);

function handleOpenChange(keys) {
  openKeys.value = keys.slice(-1);
}

function handleMenuClick({ key }) {
  router.push(key);
}
</script>
