<template>
  <div class="shell">
    <aside class="sidebar">
      <h1 class="brand">大物流平台</h1>
      <nav class="nav">
        <RouterLink to="/dashboard" class="nav-item">系统看板</RouterLink>
        <RouterLink to="/users" class="nav-item">系统管理</RouterLink>
        <RouterLink to="/operations" class="nav-item">业务作业</RouterLink>
        <RouterLink to="/prd-modules" class="nav-item">模块中心</RouterLink>
        <RouterLink to="/report-center" class="nav-item">报表中心</RouterLink>
      </nav>
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="topbar-title">物流管理平台</div>
        <div class="topbar-subtitle">采购、库存、审批与报表的一体化工作台</div>
      </header>

      <section class="content">
        <RouterView />
      </section>
    </main>
  </div>
</template>

<script setup>
import { RouterLink, RouterView } from "vue-router";
</script>
