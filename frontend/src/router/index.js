import { createRouter, createWebHistory } from "vue-router";
import DashboardPage from "../pages/DashboardPage.vue";
import MasterDataPage from "../pages/MasterDataPage.vue";
import OperationsPage from "../pages/OperationsPage.vue";
import ProfilePage from "../pages/ProfilePage.vue";
import ReportCenterPage from "../pages/ReportCenterPage.vue";
import UserPage from "../pages/UserPage.vue";

const routes = [
  { path: "/", redirect: "/home/dashboard" },
  {
    path: "/profile",
    name: "profile",
    component: ProfilePage,
    meta: {
      section: "profile",
      title: "个人中心",
    },
  },
  {
    path: "/home/dashboard",
    name: "home-dashboard",
    component: DashboardPage,
    meta: {
      section: "home",
      title: "系统看板",
      subtitle: "聚合平台总览、核心指标、快捷入口与关键业务提醒",
    },
  },
  {
    path: "/system/users",
    name: "system-users",
    component: UserPage,
    meta: {
      section: "system",
      title: "用户管理",
      subtitle: "维护用户账号、状态、角色关联与批量操作",
    },
  },
  {
    path: "/system/organizations",
    name: "system-organizations",
    component: UserPage,
    meta: {
      section: "system",
      title: "组织管理",
      subtitle: "通过组织树、详情列表与关联用户维护后勤组织结构",
    },
  },
  {
    path: "/system/permissions",
    name: "system-permissions",
    component: UserPage,
    meta: {
      section: "system",
      title: "权限管理",
      subtitle: "维护权限目录、层级关系并处理用户权限分配",
    },
  },
  {
    path: "/system/roles",
    name: "system-roles",
    component: UserPage,
    meta: {
      section: "system",
      title: "角色管理",
      subtitle: "维护角色定义、角色描述和权限范围",
    },
  },
  {
    path: "/system/logs",
    name: "system-logs",
    component: UserPage,
    meta: {
      section: "system",
      title: "操作日志",
      subtitle: "查询系统管理关键操作并按人、类型、时间追溯",
    },
  },
  {
    path: "/master-data/suppliers",
    name: "master-suppliers",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "供应商管理",
      subtitle: "维护供应商档案、导入、导出与打印模板能力",
    },
  },
  {
    path: "/master-data/manufacturers",
    name: "master-manufacturers",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "生产厂家管理",
      subtitle: "维护生产厂家档案、导入、导出与打印模板能力",
    },
  },
  {
    path: "/master-data/material-categories",
    name: "master-material-categories",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "物资分类",
      subtitle: "通过分类树和详情列表维护物资分类层级",
    },
  },
  {
    path: "/master-data/materials",
    name: "master-materials",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "物资档案",
      subtitle: "维护物资主数据、克隆、导入与模板相关能力",
    },
  },
  {
    path: "/master-data/supply-catalog",
    name: "master-supply-catalog",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "物资供货目录",
      subtitle: "维护供应商与物资的供货关系及启停用状态",
    },
  },
  {
    path: "/master-data/warehouses",
    name: "master-warehouses",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "库房档案",
      subtitle: "维护库房档案、基础属性以及导出打印能力",
    },
  },
  {
    path: "/master-data/dictionaries",
    name: "master-dictionaries",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "基础字典",
      subtitle: "统一维护字典类型、字典项与系统基础配置项",
    },
  },
  {
    path: "/master-data/inventory-periods",
    name: "master-inventory-periods",
    component: MasterDataPage,
    meta: {
      section: "master-data",
      title: "库存期间设置",
      subtitle: "维护期初数据、会计期间与单据号规则配置",
    },
  },
  {
    path: "/operations/purchase-orders",
    name: "operations-purchase-orders",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "采购订单",
      subtitle: "处理采购单据、明细编辑、审批流与状态跟踪",
    },
  },
  {
    path: "/operations/requisitions",
    name: "operations-requisitions",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "科室请领",
      subtitle: "处理请领单、克隆参照、审批与业务流转",
    },
  },
  {
    path: "/operations/stock-in",
    name: "operations-stock-in",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库入库",
      subtitle: "处理入库单据、明细、审批和打印导出",
    },
  },
  {
    path: "/operations/stock-out",
    name: "operations-stock-out",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库出库",
      subtitle: "处理出库单据、参照来源、审批和状态跟踪",
    },
  },
  {
    path: "/operations/stock-check",
    name: "operations-stock-check",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库盘点",
      subtitle: "处理盘点单、盘点录入、差异计算与审核确认",
    },
  },
  {
    path: "/operations/return-orders",
    name: "operations-return-orders",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库退货",
      subtitle: "处理退货单、参照入库与审核确认流程",
    },
  },
  {
    path: "/operations/loss-orders",
    name: "operations-loss-orders",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库报损",
      subtitle: "处理报损单、原因维护、审批流与模板打印",
    },
  },
  {
    path: "/operations/overflow-orders",
    name: "operations-overflow-orders",
    component: OperationsPage,
    meta: {
      section: "operations",
      title: "一级库报溢",
      subtitle: "处理报溢单、原因维护、审批流与模板打印",
    },
  },
  {
    path: "/warehouse/overview",
    name: "warehouse-overview",
    component: OperationsPage,
    meta: {
      section: "warehouse",
      title: "库房总览",
      subtitle: "查看库房状态、月结情况、预警数量与批量处理入口",
    },
  },
  {
    path: "/warehouse/monthly-closing",
    name: "warehouse-monthly-closing",
    component: OperationsPage,
    meta: {
      section: "warehouse",
      title: "月结管理",
      subtitle: "处理预月结、正式月结、反月结和月结记录查询",
    },
  },
  {
    path: "/warehouse/audit",
    name: "warehouse-audit",
    component: OperationsPage,
    meta: {
      section: "warehouse",
      title: "一键核查",
      subtitle: "执行库房核查、查看异常结果并联动业务处理",
    },
  },
  {
    path: "/warehouse/inventory-alerts",
    name: "warehouse-inventory-alerts",
    component: OperationsPage,
    meta: {
      section: "warehouse",
      title: "库存预警",
      subtitle: "维护预警配置、查看预警记录与处理结果",
    },
  },
  {
    path: "/reports/query",
    name: "reports-query",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "报表查询",
      subtitle: "用于兼容旧入口，统一承载报表查询能力",
    },
  },
  {
    path: "/reports/financial",
    name: "reports-financial",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "财务类报表",
      subtitle: "聚合进销存、入库、出库、暂估与发票类财务报表",
    },
  },
  {
    path: "/reports/inventory",
    name: "reports-inventory",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "库存类报表",
      subtitle: "聚合库存现存量、台账、出入库流水与明细报表",
    },
  },
  {
    path: "/reports/template-designer",
    name: "reports-template-designer",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "模板设计",
      subtitle: "通过字段组件区、编辑区和属性区完成模板设计",
    },
  },
  {
    path: "/reports/template-manager",
    name: "reports-template-manager",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "模板管理",
      subtitle: "报表模板列表、默认模板设置与设计器入口",
    },
  },
  {
    path: "/reports/operation-logs",
    name: "reports-operation-logs",
    component: ReportCenterPage,
    meta: {
      section: "reports",
      title: "报表操作日志",
      subtitle: "查看查询、导出、打印及模板操作日志",
    },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
