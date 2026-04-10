<template>
  <div class="dashboard-grid">
    <section class="dashboard-hero">
      <div class="dashboard-hero-copy">
        <p class="section-kicker">Logistics Control Tower</p>
        <h2>把采购、库存和报表放进同一张运营驾驶舱</h2>
        <p class="muted hero-muted">
          用更清晰的状态分层和关键入口，帮助团队快速判断系统运行情况，并进入当天最重要的工作流。
        </p>
      </div>

      <div class="hero-actions">
        <button class="btn primary" @click="loadHealth">刷新系统状态</button>
        <RouterLink to="/operations" class="btn hero-link">进入业务作业</RouterLink>
      </div>
    </section>

    <section class="metric-strip">
      <article v-for="item in quickMetrics" :key="item.label" class="metric-card">
        <span>{{ item.label }}</span>
        <strong>{{ item.value }}</strong>
        <small>{{ item.note }}</small>
      </article>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h3>服务健康度</h3>
          <p class="muted">后端服务、当前状态与接口时间戳</p>
        </div>
        <span :class="['status', health.status === 'healthy' ? 'on' : 'off']">
          {{ statusText }}
        </span>
      </div>

      <div class="health-overview">
        <div class="health-card" :class="{ ok: health.status === 'healthy' }">
          <span>后端服务</span>
          <strong>{{ health.service || "-" }}</strong>
        </div>
        <div class="health-card" :class="{ ok: health.status === 'healthy' }">
          <span>运行状态</span>
          <strong>{{ health.status || "-" }}</strong>
        </div>
        <div class="health-card" :class="{ ok: health.status === 'healthy' }">
          <span>服务时间</span>
          <strong>{{ health.time || "-" }}</strong>
        </div>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h3>工作入口</h3>
          <p class="muted">常用模块入口经过收敛，降低切换成本</p>
        </div>
      </div>

      <div class="shortcut-grid">
        <RouterLink
          v-for="item in shortcuts"
          :key="item.to"
          :to="item.to"
          class="shortcut-card"
        >
          <span class="shortcut-tag">{{ item.tag }}</span>
          <strong>{{ item.title }}</strong>
          <p>{{ item.description }}</p>
        </RouterLink>
      </div>
    </section>

    <section class="panel dashboard-notes">
      <div class="panel-head">
        <div>
          <h3>本次重构方向</h3>
          <p class="muted">先把页面骨架、信息层次和视觉一致性整理出来</p>
        </div>
      </div>

      <div class="notes-grid">
        <div class="note-card">
          <strong>统一壳层</strong>
          <p>侧边导航、顶部信息和内容容器统一到一个设计语言里。</p>
        </div>
        <div class="note-card">
          <strong>强化首页</strong>
          <p>首页不再只是状态文本，而是一个能快速进入业务场景的看板。</p>
        </div>
        <div class="note-card">
          <strong>兼容移动端</strong>
          <p>补上小屏导航切换，避免在平板和小窗口里完全挤压布局。</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink } from "vue-router";
import { fetchHealth } from "../api/health";

const health = reactive({
  service: "",
  status: "",
  time: "",
});
const error = ref("");

const statusText = computed(() =>
  health.status === "healthy" ? "健康运行" : health.status || "等待检测"
);

const quickMetrics = computed(() => [
  { label: "系统状态", value: statusText.value, note: "服务可用性概览" },
  { label: "服务名", value: health.service || "-", note: "接口返回标识" },
  { label: "刷新时间", value: health.time || "-", note: "最近一次拉取结果" },
  { label: "主入口", value: "5 个模块", note: "覆盖核心工作流" },
]);

const shortcuts = [
  {
    to: "/users",
    tag: "Admin",
    title: "系统管理",
    description: "统一维护账号、组织与权限结构。",
  },
  {
    to: "/operations",
    tag: "Ops",
    title: "业务作业",
    description: "集中处理采购、入库、出库和盘点。",
  },
  {
    to: "/report-center",
    tag: "Data",
    title: "报表中心",
    description: "查看统计结果并导出经营数据。",
  },
];

async function loadHealth() {
  error.value = "";
  try {
    const data = await fetchHealth();
    health.service = data.service;
    health.status = data.status;
    health.time = data.time;
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadHealth);
</script>
