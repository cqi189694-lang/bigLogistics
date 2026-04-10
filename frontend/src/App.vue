<template>
  <div class="app-shell">
    <aside :class="['sidebar', isSidebarOpen ? 'open' : '']">
      <div class="sidebar-panel">
        <div class="brand-block">
          <div class="brand-badge">BL</div>
          <div>
            <p class="brand-eyebrow">Big Logistics</p>
            <h1 class="brand">大后勤管理平台</h1>
          </div>
        </div>

        <p class="sidebar-summary">
          采购、库存、审批和报表统一协同，让作业链路在一个工作台里完成闭环。
        </p>

        <nav class="nav">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="nav-item"
            @click="isSidebarOpen = false"
          >
            <span class="nav-title">{{ item.label }}</span>
            <span class="nav-desc">{{ item.description }}</span>
          </RouterLink>
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-kpi">
            <span>今日焦点</span>
            <strong>运营状态稳定</strong>
          </div>
          <div class="sidebar-kpi">
            <span>工作模式</span>
            <strong>可视化协同</strong>
          </div>
        </div>
      </div>
    </aside>

    <div
      v-if="isSidebarOpen"
      class="sidebar-backdrop"
      @click="isSidebarOpen = false"
    />

    <main class="main-shell">
      <header class="topbar">
        <div class="topbar-main">
          <button class="nav-toggle" type="button" @click="isSidebarOpen = !isSidebarOpen">
            {{ isSidebarOpen ? "关闭" : "菜单" }}
          </button>

          <div>
            <p class="topbar-kicker">后勤数字运营平台</p>
            <div class="topbar-title-row">
              <h2 class="topbar-title">{{ pageTitle }}</h2>
              <span class="topbar-chip">Vue 3</span>
            </div>
            <p class="topbar-subtitle">{{ pageSubtitle }}</p>
          </div>
        </div>

        <div class="topbar-actions">
          <div class="topbar-stat">
            <span>导航模块</span>
            <strong>{{ navItems.length }}</strong>
          </div>
          <div class="topbar-stat">
            <span>当前路由</span>
            <strong>{{ route.name }}</strong>
          </div>
        </div>
      </header>

      <section class="content-shell">
        <RouterView />
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";

const route = useRoute();
const isSidebarOpen = ref(false);

const navItems = [
  { to: "/dashboard", label: "系统看板", description: "查看平台总览与运行状态" },
  { to: "/users", label: "系统管理", description: "管理用户组织与权限配置" },
  { to: "/operations", label: "业务作业", description: "处理采购、出入库与盘点流程" },
  { to: "/prd-modules", label: "模块中心", description: "按模块维护记录与流程模板" },
  { to: "/report-center", label: "报表中心", description: "集中查询、导出与打印报表" },
];

const pageTitle = computed(() => route.meta.title || "大后勤管理平台");
const pageSubtitle = computed(
  () => route.meta.subtitle || "聚焦关键任务、业务协同和数据可视化"
);
</script>
