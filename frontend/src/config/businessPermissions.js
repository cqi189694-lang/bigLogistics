export const businessModulePermissions = {
  purchase: {
    view: "sys:biz:purchase:view",
    manage: "sys:biz:purchase:manage",
    approve: "sys:biz:purchase:approve",
    workflow: "sys:biz:purchase:workflow",
  },
  requisition: {
    view: "sys:biz:requisition:view",
    manage: "sys:biz:requisition:manage",
    approve: "sys:biz:requisition:approve",
    workflow: "sys:biz:requisition:workflow",
  },
  stockIn: {
    view: "sys:biz:stock-in:view",
    manage: "sys:biz:stock-in:manage",
    approve: "sys:biz:stock-in:approve",
    workflow: "sys:biz:stock-in:workflow",
  },
  stockOut: {
    view: "sys:biz:stock-out:view",
    manage: "sys:biz:stock-out:manage",
    approve: "sys:biz:stock-out:approve",
    workflow: "sys:biz:stock-out:workflow",
  },
  stockCheck: {
    view: "sys:biz:stock-check:view",
    manage: "sys:biz:stock-check:manage",
    approve: "sys:biz:stock-check:approve",
    workflow: "sys:biz:stock-check:workflow",
  },
  returnOrder: {
    view: "sys:biz:return:view",
    manage: "sys:biz:return:manage",
    approve: "sys:biz:return:approve",
    workflow: "sys:biz:return:workflow",
  },
  lossOrder: {
    view: "sys:biz:loss:view",
    manage: "sys:biz:loss:manage",
    approve: "sys:biz:loss:approve",
    workflow: "sys:biz:loss:workflow",
  },
  overflowOrder: {
    view: "sys:biz:overflow:view",
    manage: "sys:biz:overflow:manage",
    approve: "sys:biz:overflow:approve",
    workflow: "sys:biz:overflow:workflow",
  },
};

export const businessRoutePermissions = {
  "/operations/purchase-orders": Object.values(businessModulePermissions.purchase),
  "/operations/requisitions": Object.values(businessModulePermissions.requisition),
  "/operations/stock-in": Object.values(businessModulePermissions.stockIn),
  "/operations/stock-out": Object.values(businessModulePermissions.stockOut),
  "/operations/stock-check": Object.values(businessModulePermissions.stockCheck),
  "/operations/return-orders": Object.values(businessModulePermissions.returnOrder),
  "/operations/loss-orders": Object.values(businessModulePermissions.lossOrder),
  "/operations/overflow-orders": Object.values(businessModulePermissions.overflowOrder),
};
