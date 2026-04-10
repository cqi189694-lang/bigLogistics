import { createRouter, createWebHistory } from "vue-router";
import DashboardPage from "../pages/DashboardPage.vue";
import ModuleCenterPage from "../pages/ModuleCenterPage.vue";
import OperationsPage from "../pages/OperationsPage.vue";
import ReportCenterPage from "../pages/ReportCenterPage.vue";
import UserPage from "../pages/UserPage.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/dashboard" },
    {
      path: "/dashboard",
      name: "dashboard",
      component: DashboardPage,
      meta: {
        title: "系统看板",
        subtitle: "聚合平台健康状态、核心入口与运营概览",
      },
    },
    {
      path: "/users",
      name: "users",
      component: UserPage,
      meta: {
        title: "系统管理",
        subtitle: "统一维护用户、组织、角色、权限与操作日志",
      },
    },
    {
      path: "/operations",
      name: "operations",
      component: OperationsPage,
      meta: {
        title: "业务作业",
        subtitle: "围绕采购、入出库、盘点与审批流程开展日常运营",
      },
    },
    {
      path: "/prd-modules",
      name: "prd-modules",
      component: ModuleCenterPage,
      meta: {
        title: "模块中心",
        subtitle: "按产品模块维度管理数据记录、模板和流程配置",
      },
    },
    {
      path: "/report-center",
      name: "report-center",
      component: ReportCenterPage,
      meta: {
        title: "报表中心",
        subtitle: "集中处理查询、导出、打印预览与报表模板管理",
      },
    },
  ],
});

export default router;
