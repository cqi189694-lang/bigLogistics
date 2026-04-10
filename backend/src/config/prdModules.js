export const prdModules = [
  { key: "users", name: "用户管理", category: "用户管理", features: ["create", "update", "query", "enable", "disable", "resetPassword", "assignRole"] },
  { key: "organizations", name: "组织管理", category: "用户管理", features: ["create", "update", "delete", "query", "tree"] },
  { key: "roles", name: "角色管理", category: "用户管理", features: ["create", "update", "delete", "query", "bindPermissions"] },
  { key: "permissions", name: "权限管理", category: "用户管理", features: ["create", "update", "delete", "query"] },

  { key: "enterprise-dict", name: "供应商/生产厂商字典", category: "总字典管理", features: ["create", "import", "update", "delete", "query", "print", "export", "enable", "disable", "templateDesign"] },
  { key: "material-categories", name: "物资分类字典", category: "总字典管理", features: ["create", "update", "delete", "query", "hierarchy"] },
  { key: "material-master", name: "物资档案字典", category: "总字典管理", features: ["create", "clone", "import", "update", "delete", "query", "print", "export", "enable", "disable", "templateDesign"] },
  { key: "material-supplier-catalog", name: "物资供货目录字典", category: "总字典管理", features: ["bind", "query", "enable", "disable"] },
  { key: "warehouse-archives", name: "库房档案字典", category: "总字典管理", features: ["create", "update", "delete", "query", "print", "export"] },
  { key: "base-dictionaries", name: "基础字典管理", category: "总字典管理", features: ["create", "update", "delete", "query", "enable", "disable"] },
  { key: "inventory-opening", name: "库存期初维护", category: "总字典管理", features: ["create", "import", "update", "delete", "query", "print", "export"] },
  { key: "accounting-periods", name: "会计期间维护", category: "总字典管理", features: ["create", "batchGenerate", "update", "query", "enable", "disable"] },
  { key: "document-number-rules", name: "业务单据号规则", category: "总字典管理", features: ["create", "update", "delete", "preview", "query", "enable", "disable"] },

  { key: "purchase-orders", name: "采购订单全流程", category: "采购管理", features: ["create", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },

  { key: "requisitions", name: "科室物资申请管理", category: "库存管理", features: ["create", "clone", "fromHistory", "update", "delete", "query", "print", "export", "auditFlow", "autoRoute"] },
  { key: "stock-in-orders", name: "一级库入库管理", category: "库存管理", features: ["create", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "stock-out-orders", name: "一级库出库管理", category: "库存管理", features: ["create", "fromRequisition", "fromStockIn", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "stock-check-orders", name: "一级库库存月结盘点", category: "库存管理", features: ["create", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "return-orders", name: "一级库物资退货管理", category: "库存管理", features: ["create", "fromStockIn", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "loss-orders", name: "一级库报损管理", category: "库存管理", features: ["create", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "overflow-orders", name: "一级库报溢管理", category: "库存管理", features: ["create", "update", "delete", "query", "print", "export", "auditFlow", "statusTrack", "templateDesign"] },
  { key: "warehouse-operations", name: "库房管理(月结/预警)", category: "库存管理", features: ["preClose", "close", "reverseClose", "tempSeal", "oneClickCheck", "stockLimitConfig", "stockWarning"] },
  { key: "stock-warning-records", name: "库存预警记录", category: "库存管理", features: ["query", "handle"] },

  { key: "report-center", name: "报表管理", category: "报表管理", features: ["query", "export", "print", "templateDesign", "templateManage", "operationLog", "queryPreference"] }
];

export const moduleKeySet = new Set(prdModules.map((m) => m.key));
