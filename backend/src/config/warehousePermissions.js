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

export const warehouseReadPermissionCodes = [
  warehousePermissions.overviewView,
  warehousePermissions.monthlyView,
  warehousePermissions.auditView,
  warehousePermissions.warningView,
];
