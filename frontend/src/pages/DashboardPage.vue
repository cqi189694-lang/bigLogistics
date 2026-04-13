<template>
  <div class="page-shell dashboard-grid">
    <a-card :bordered="false" class="dashboard-hero">
      <div class="dashboard-hero__content">
        <div class="dashboard-hero__main">
          <div class="dashboard-hero__kicker">Hospital Logistics</div>
          <h2>首页看板</h2>
          <p class="dashboard-hero__summary">
            统一后台结构，通过把系统状态、核心入口、角色关注点和待办提醒集中到此处，帮助管理员、业务人员和库房负责人快速进入对应工作区。
          </p>
          <a-space wrap class="dashboard-hero__actions">
            <a-button type="primary" ghost @click="loadHealth">刷新系统状态</a-button>
            <RouterLink :to="sectionEntryMap.operations">
              <a-button>进入业务作业</a-button>
            </RouterLink>
            <RouterLink :to="sectionEntryMap.warehouse">
              <a-button>查看库房管理</a-button>
            </RouterLink>
          </a-space>
        </div>

        <div class="dashboard-hero__side">
          <div class="dashboard-signal-card">
            <span>服务器状态</span>
            <strong>{{ statusText }}</strong>
          </div>
          <div class="dashboard-signal-card">
            <span>最近刷新</span>
            <strong>{{ health.time ? formattedRefreshTime : "--:--" }}</strong>
            <small>{{ health.time ? "健康检查已更新" : "尚未获取检查结果" }}</small>
          </div>
          <div class="dashboard-signal-card">
            <span>核心覆盖</span>
            <strong>{{ sectionCount }} 个一级模块</strong>
            <small>系统、主数据、业务、库房、报表统一入口</small>
          </div>
        </div>
      </div>
    </a-card>

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :xl="14">
        <a-card :bordered="false" class="page-card" title="常用入口">
          <a-row :gutter="[16, 16]">
            <a-col :xs="24" :md="12" v-for="item in shortcuts" :key="item.to">
              <RouterLink :to="item.to" class="dashboard-shortcut-link">
                <a-card size="small" class="shortcut-card dashboard-shortcut-card">
                  <div class="dashboard-shortcut-card__tag">{{ item.tag }}</div>
                  <h3>{{ item.title }}</h3>
                  <p class="page-description">{{ item.description }}</p>
                  <div class="dashboard-shortcut-card__meta">
                    <span>{{ item.note }}</span>
                  </div>
                </a-card>
              </RouterLink>
            </a-col>
          </a-row>
        </a-card>
      </a-col>

      <a-col :xs="24" :xl="10">
        <a-card :bordered="false" class="page-card" title="角色关注点">
          <a-list :data-source="roleFocusList" item-layout="vertical">
            <template #renderItem="{ item }">
              <a-list-item class="dashboard-focus-item">
                <a-list-item-meta :title="item.title" :description="item.description" />
                <div class="dashboard-focus-item__footer">
                  <a-tag color="blue">{{ item.role }}</a-tag>
                  <RouterLink :to="item.to">进入处理</RouterLink>
                </div>
              </a-list-item>
            </template>
          </a-list>
        </a-card>
      </a-col>

      <a-col :xs="24" :xl="12">
        <a-card :bordered="false" class="page-card" title="服务健康度">
          <a-descriptions :column="1" bordered size="middle">
            <a-descriptions-item label="后端服务">
              {{ health.service || "-" }}
            </a-descriptions-item>
            <a-descriptions-item label="运行状态">
              <a-tag :color="health.status === 'healthy' ? 'green' : 'blue'">
                {{ statusText }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="服务时间">
              {{ health.time || "-" }}
            </a-descriptions-item>
          </a-descriptions>
          <a-alert
            v-if="error"
            style="margin-top: 16px"
            type="error"
            show-icon
            :message="error"
          />
        </a-card>
      </a-col>

      <a-col :xs="24" :xl="12">
        <a-card :bordered="false" class="page-card" title="首页使用说明">
          <div class="dashboard-notes">
            <div v-for="item in dashboardNotes" :key="item.title" class="dashboard-note-card">
              <strong>{{ item.title }}</strong>
              <p>{{ item.description }}</p>
            </div>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { RouterLink } from "vue-router";
import { fetchHealth } from "../api/health";
import { navTree } from "../config/navigation";

const health = reactive({
  service: "",
  status: "",
  time: "",
});
const error = ref("");

const sectionEntryMap = Object.fromEntries(
  navTree.map((group) => [group.key, group.children[0]?.to]).filter(([, to]) => Boolean(to))
);

const statusText = computed(() =>
  health.status === "healthy" ? "健康运行" : health.status || "等待检测"
);
const sectionCount = computed(() => navTree.length);
const formattedRefreshTime = computed(() => {
  if (!health.time) return "";
  const date = new Date(health.time);
  if (Number.isNaN(date.getTime())) return health.time;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
});

const shortcuts = [
  {
    to: sectionEntryMap.system,
    tag: "Admin",
    title: "系统管理",
    description: "维护账号、组织、角色、权限和日志相关配置。",
    note: "适合管理员进入用户与权限工作区",
  },
  {
    to: sectionEntryMap.operations,
    tag: "Ops",
    title: "业务作业",
    description: "处理采购、请领、出入库、盘点和单据审批。",
    note: "适合业务经办人与审核流跟踪",
  },
  {
    to: sectionEntryMap.warehouse,
    tag: "Warehouse",
    title: "库房管理",
    description: "查看库房总览、月结管理、一键核查和库存预警。",
    note: "适合库房负责人处理异常与预警",
  },
  {
    to: sectionEntryMap.reports,
    tag: "Data",
    title: "报表中心",
    description: "进行查询统计、导出打印和模板管理。",
    note: "适合统计分析与报表输出",
  },
  {
    to: sectionEntryMap["master-data"],
    tag: "Master",
    title: "模块中心",
    description: "查看字典、模板、流程与基础配置项。",
    note: "适合主数据维护与配置管理",
  },
];

const roleFocusList = [
  {
    role: "管理员",
    title: "优先检查用户、角色和权限配置是否完整",
    description: "系统管理模块承担账号、组织和权限配置，是后台上线前的基础检查项。",
    to: sectionEntryMap.system,
  },
  {
    role: "业务经办",
    title: "从采购、请领和出入库工作台开始处理日常单据",
    description: "业务作业模块已按采购、请领、入库、出库等场景拆开，可直接进入对应单据页。",
    to: sectionEntryMap.operations,
  },
  {
    role: "库房负责人",
    title: "关注月结状态、核查异常和库存预警处理",
    description: "库房管理模块已拆为总览、月结、一键核查、库存预警四类入口。",
    to: sectionEntryMap.warehouse,
  },
];

const dashboardNotes = [
  {
    title: "入口按职责划分",
    description: "首页不承载复杂查询，重点承担全局概览和高频入口跳转，符合 PRD 中统一后台壳层定位。",
  },
  {
    title: "二级页面承载操作",
    description: "查询、表格、树形导航、审批流和打印模板等复杂交互，继续放在对应业务页面中处理。",
  },
  {
    title: "看板强调可进入性",
    description: "首页优先回答“现在系统是否可用”“我要去哪里处理业务”“当前关注什么”，避免堆叠过多明细表格。",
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
