export const navTree = [
  {
    key: "home",
    label: "首页",
    children: [
      {
        to: "/home/dashboard",
        label: "系统看板",
        description: "平台总览、关键指标与快捷入口",
      },
    ],
  },
  {
    key: "system",
    label: "系统管理",
    children: [
      {
        to: "/system/users",
        label: "用户管理",
        description: "账号维护、状态控制与批量操作",
      },
      {
        to: "/system/organizations",
        label: "组织管理",
        description: "组织树维护与关联用户查看",
      },
      {
        to: "/system/roles",
        label: "角色管理",
        description: "角色定义与权限范围维护",
      },
      {
        to: "/system/permissions",
        label: "权限管理",
        description: "权限目录维护与用户权限分配",
      },
      {
        to: "/system/logs",
        label: "操作日志",
        description: "系统管理关键操作追溯",
      },
    ],
  },
  {
    key: "master-data",
    label: "主数据管理",
    children: [
      {
        to: "/master-data/suppliers",
        label: "供应商管理",
        description: "供应商档案与模板能力",
      },
      {
        to: "/master-data/manufacturers",
        label: "生产厂家管理",
        description: "生产厂家档案与模板能力",
      },
      {
        to: "/master-data/material-categories",
        label: "物资分类",
        description: "分类树与层级维护",
      },
      {
        to: "/master-data/materials",
        label: "物资档案",
        description: "物资主数据与克隆导入",
      },
      {
        to: "/master-data/supply-catalog",
        label: "物资供货目录",
        description: "供货关系与启停用维护",
      },
      {
        to: "/master-data/warehouses",
        label: "库房档案",
        description: "库房主数据维护",
      },
      {
        to: "/master-data/dictionaries",
        label: "基础字典",
        description: "字典类型与字典项维护",
      },
      {
        to: "/master-data/inventory-periods",
        label: "库存期间设置",
        description: "期初、期间与单据号规则配置",
      },
    ],
  },
  {
    key: "operations",
    label: "业务作业",
    children: [
      {
        to: "/operations/purchase-orders",
        label: "采购订单",
        description: "采购单据与审批流",
      },
      {
        to: "/operations/requisitions",
        label: "科室请领",
        description: "请领业务与流转处理",
      },
      {
        to: "/operations/stock-in",
        label: "一级库入库",
        description: "入库单据与状态跟踪",
      },
      {
        to: "/operations/stock-out",
        label: "一级库出库",
        description: "出库单据与状态跟踪",
      },
      {
        to: "/operations/stock-check",
        label: "一级库盘点",
        description: "盘点录入与差异计算",
      },
      {
        to: "/operations/return-orders",
        label: "一级库退货",
        description: "退货单据与审核确认",
      },
      {
        to: "/operations/loss-orders",
        label: "一级库报损",
        description: "报损业务与模板打印",
      },
      {
        to: "/operations/overflow-orders",
        label: "一级库报溢",
        description: "报溢业务与模板打印",
      },
    ],
  },
  {
    key: "warehouse",
    label: "库房管理",
    children: [
      {
        to: "/warehouse/overview",
        label: "库房总览",
        description: "查看库房状态与预警数量",
      },
      {
        to: "/warehouse/monthly-closing",
        label: "月结管理",
        description: "处理月结、反月结与记录",
      },
      {
        to: "/warehouse/audit",
        label: "一键核查",
        description: "执行核查并查看异常结果",
      },
      {
        to: "/warehouse/inventory-alerts",
        label: "库存预警",
        description: "预警配置与处理记录",
      },
    ],
  },
  {
    key: "reports",
    label: "报表中心",
    children: [
      {
        to: "/reports/financial",
        label: "财务类报表",
        description: "查看进销存、入库、出库、暂估与发票类报表",
      },
      {
        to: "/reports/inventory",
        label: "库存类报表",
        description: "查看库存现存量、台账、流水与明细报表",
      },
      {
        to: "/reports/template-designer",
        label: "模板设计",
        description: "进入三栏式模板设计器进行预览与保存",
      },
      {
        to: "/reports/template-manager",
        label: "模板管理",
        description: "查询模板列表、默认模板与批量删除",
      },
      {
        to: "/reports/operation-logs",
        label: "报表操作日志",
        description: "查询、导出、打印及模板操作追踪",
      },
    ],
  },
];

export const masterDataRouteConfig = {
  "/master-data/suppliers": {
    category: "供应商管理",
    description: "聚焦供应商基础档案、模板与导出打印能力。",
    moduleKeys: ["enterprise-dict"],
    moduleLabels: {
      "enterprise-dict": "供应商管理",
    },
  },
  "/master-data/manufacturers": {
    category: "生产厂家管理",
    description: "聚焦生产厂家档案维护与模板能力，不再混入其他字典模块。",
    moduleKeys: ["enterprise-dict"],
    moduleLabels: {
      "enterprise-dict": "生产厂家管理",
    },
  },
  "/master-data/material-categories": {
    category: "物资分类",
    description: "仅保留物资分类相关模块，便于围绕分类树和层级维护操作。",
    moduleKeys: ["material-categories"],
    moduleLabels: {
      "material-categories": "物资分类字典",
    },
  },
  "/master-data/materials": {
    category: "物资档案",
    description: "展示物资主数据维护所需的核心模块，不混入其他二级菜单。",
    moduleKeys: ["material-master"],
    moduleLabels: {
      "material-master": "物资档案",
    },
  },
  "/master-data/supply-catalog": {
    category: "物资供货目录",
    description: "围绕供应商与物资关系维护展开，避免和字典类模块交叉。",
    moduleKeys: ["material-supplier-catalog"],
    moduleLabels: {
      "material-supplier-catalog": "物资供货目录",
    },
  },
  "/master-data/warehouses": {
    category: "库房档案",
    description: "聚焦库房主数据与基础属性维护。",
    moduleKeys: ["warehouse-archives"],
    moduleLabels: {
      "warehouse-archives": "库房档案",
    },
  },
  "/master-data/dictionaries": {
    category: "基础字典",
    description: "只展示基础字典自身的维护入口，避免和库存期间类配置混排。",
    moduleKeys: ["base-dictionaries"],
    moduleLabels: {
      "base-dictionaries": "基础字典管理",
    },
  },
  "/master-data/inventory-periods": {
    category: "库存期间设置",
    description: "将期初、会计期间、单据号规则归为同一业务组，便于连续维护。",
    moduleKeys: ["inventory-opening", "accounting-periods", "document-number-rules"],
    moduleLabels: {
      "inventory-opening": "库存期初维护",
      "accounting-periods": "会计期间维护",
      "document-number-rules": "业务单据号规则",
    },
  },
};
