export const warehousePermissions = {
  overviewView: "sys:warehouse:overview:view",
  monthlyView: "sys:warehouse:monthly:view",
  monthlyManage: "sys:warehouse:monthly:manage",
  monthlyReverse: "sys:warehouse:monthly:reverse",
  auditView: "sys:warehouse:audit:view",
  auditRun: "sys:warehouse:audit:run",
  warningView: "sys:warehouse:warning:view",
  warningConfig: "sys:warehouse:warning:config",
  warningScan: "sys:warehouse:warning:scan",
  warningHandle: "sys:warehouse:warning:handle",
};

export const warehouseRoutePermissions = {
  "/warehouse/overview": [warehousePermissions.overviewView],
  "/warehouse/monthly-closing": [
    warehousePermissions.monthlyView,
    warehousePermissions.monthlyManage,
    warehousePermissions.monthlyReverse,
  ],
  "/warehouse/audit": [
    warehousePermissions.auditView,
    warehousePermissions.auditRun,
  ],
  "/warehouse/inventory-alerts": [
    warehousePermissions.warningView,
    warehousePermissions.warningConfig,
    warehousePermissions.warningScan,
    warehousePermissions.warningHandle,
  ],
};
