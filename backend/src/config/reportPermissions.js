export const reportPermissions = {
  manage: "sys:report:manage",
  query: "sys:report:query",
  export: "sys:report:export",
  print: "sys:report:print",
  templateDesign: "sys:report:template-design",
  templateManage: "sys:report:template-manage",
  logView: "sys:report:log-view",
};

export const reportPermissionGroups = {
  query: [reportPermissions.query, reportPermissions.manage],
  export: [reportPermissions.export, reportPermissions.manage],
  print: [reportPermissions.print, reportPermissions.manage],
  templateRead: [
    reportPermissions.templateDesign,
    reportPermissions.templateManage,
    reportPermissions.print,
    reportPermissions.manage,
  ],
  templateWrite: [reportPermissions.templateManage, reportPermissions.manage],
  templateDesign: [
    reportPermissions.templateDesign,
    reportPermissions.templateManage,
    reportPermissions.manage,
  ],
  logView: [reportPermissions.logView, reportPermissions.manage],
};

