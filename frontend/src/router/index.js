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
    { path: "/dashboard", name: "dashboard", component: DashboardPage },
    { path: "/users", name: "users", component: UserPage },
    { path: "/operations", name: "operations", component: OperationsPage },
    { path: "/prd-modules", name: "prd-modules", component: ModuleCenterPage },
    { path: "/report-center", name: "report-center", component: ReportCenterPage },
  ],
});

export default router;
