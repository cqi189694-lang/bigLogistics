export const masterDataModulePermissions = {
  "enterprise-dict": {
    view: "sys:master:enterprise:view",
    manage: "sys:master:enterprise:manage",
  },
  "material-categories": {
    view: "sys:master:category:view",
    manage: "sys:master:category:manage",
  },
  "material-master": {
    view: "sys:master:material:view",
    manage: "sys:master:material:manage",
  },
  "material-supplier-catalog": {
    view: "sys:master:supply-catalog:view",
    manage: "sys:master:supply-catalog:manage",
  },
  "warehouse-archives": {
    view: "sys:master:warehouse:view",
    manage: "sys:master:warehouse:manage",
  },
  "base-dictionaries": {
    view: "sys:master:dictionary:view",
    manage: "sys:master:dictionary:manage",
  },
  "inventory-opening": {
    view: "sys:master:opening:view",
    manage: "sys:master:opening:manage",
  },
  "accounting-periods": {
    view: "sys:master:period:view",
    manage: "sys:master:period:manage",
  },
  "document-number-rules": {
    view: "sys:master:bill-rule:view",
    manage: "sys:master:bill-rule:manage",
  },
};

export const masterDataViewPermissionCodes = Object.values(masterDataModulePermissions).map(
  (item) => item.view
);
