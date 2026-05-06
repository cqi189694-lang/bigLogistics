export const reportPermissions = {
  manage: "sys:report:manage",
  query: "sys:report:query",
  export: "sys:report:export",
  print: "sys:report:print",
  templateDesign: "sys:report:template-design",
  templateManage: "sys:report:template-manage",
  logView: "sys:report:log-view",
};

export const reportRoutePermissions = {
  "/reports/query": [reportPermissions.query, reportPermissions.manage],
  "/reports/financial": [reportPermissions.query, reportPermissions.manage],
  "/reports/inventory": [reportPermissions.query, reportPermissions.manage],
  "/reports/template-designer": [
    reportPermissions.templateDesign,
    reportPermissions.templateManage,
    reportPermissions.manage,
  ],
  "/reports/template-manager": [reportPermissions.templateManage, reportPermissions.manage],
  "/reports/operation-logs": [reportPermissions.logView, reportPermissions.manage],
};

