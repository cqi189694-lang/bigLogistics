import { Router } from "express";
import {
  approveOrderController,
  createPrintTemplateController,
  createOrderController,
  deleteOrderController,
  deleteWarningRecordController,
  downloadTemplateController,
  downloadMonthlyReportController,
  deleteWarningConfigController,
  exportOrdersController,
  getPrintTemplatesController,
  getModuleWorkflowController,
  getCurrentStockController,
  getMonthlyReportPreviewController,
  getOrderDetailController,
  getOverviewController,
  listWarehouseStockMaterialsController,
  listOrdersController,
  listCheckReportsController,
  listMonthlyRecordsController,
  listWorkflowApproversController,
  listWarningConfigsController,
  listWarningRecordsController,
  logsController,
  rejectOrderController,
  runMonthlyActionController,
  runOneClickCheckController,
  runWarningScanController,
  saveModuleWorkflowController,
  saveWarningConfigController,
  printOrdersController,
  submitOrderController,
  setDefaultPrintTemplateController,
  timelineController,
  updatePrintTemplateController,
  updateOrderController,
  handleWarningRecordController,
} from "../controllers/businessController.js";
import {
  businessModulePermissions,
  businessReadPermissionCodes,
} from "../config/businessPermissions.js";
import {
  warehousePermissions,
  warehouseReadPermissionCodes,
} from "../config/warehousePermissions.js";
import { requirePermission } from "../middleware/requirePermission.js";

const router = Router();

function resolveBusinessModulePermission(moduleKey) {
  const permission = businessModulePermissions[moduleKey];
  if (!permission) {
    const error = new Error("业务模块不存在");
    error.status = 404;
    throw error;
  }
  return permission;
}

function createBusinessPermissionMiddleware(permissionTypes) {
  return function businessPermissionMiddleware(req, res, next) {
    try {
      const permission = resolveBusinessModulePermission(req.params.moduleKey);
      const codes = permissionTypes.map((key) => permission[key]).filter(Boolean);
      return requirePermission(codes)(req, res, next);
    } catch (error) {
      next(error);
      return undefined;
    }
  };
}

const requireBusinessRead = createBusinessPermissionMiddleware([
  "view",
  "manage",
  "approve",
  "workflow",
]);
const requireBusinessManage = createBusinessPermissionMiddleware(["manage"]);
const requireBusinessApprove = createBusinessPermissionMiddleware(["approve"]);
const requireBusinessWorkflow = createBusinessPermissionMiddleware(["workflow"]);
const overviewReadPermissions = [...businessReadPermissionCodes, ...warehouseReadPermissionCodes];
const monthlyReadPermissions = [
  warehousePermissions.monthlyView,
  warehousePermissions.monthlyManage,
  warehousePermissions.monthlyReverse,
];
const monthlyManagePermissions = [
  warehousePermissions.monthlyManage,
];
const auditReadPermissions = [
  warehousePermissions.auditView,
  warehousePermissions.auditRun,
];
const warningReadPermissions = [
  warehousePermissions.warningView,
  warehousePermissions.warningConfig,
  warehousePermissions.warningScan,
  warehousePermissions.warningHandle,
];

router.get("/overview", requirePermission(overviewReadPermissions), getOverviewController);
router.get("/inventory/materials", requirePermission(overviewReadPermissions), listWarehouseStockMaterialsController);
router.get("/inventory/current", requirePermission(overviewReadPermissions), getCurrentStockController);
router.get("/logs", requirePermission(overviewReadPermissions), logsController);
router.get("/warning-configs", requirePermission(warningReadPermissions), listWarningConfigsController);
router.post("/warning-configs", requirePermission(warehousePermissions.warningConfig), saveWarningConfigController);
router.delete("/warning-configs/:id", requirePermission(warehousePermissions.warningConfig), deleteWarningConfigController);
router.post("/warning-scan", requirePermission(warehousePermissions.warningScan), runWarningScanController);
router.get("/warning-records", requirePermission(warningReadPermissions), listWarningRecordsController);
router.patch(
  "/warning-records/:id/handle",
  requirePermission(warehousePermissions.warningHandle),
  handleWarningRecordController
);
router.delete(
  "/warning-records/:id",
  requirePermission(warehousePermissions.warningHandle),
  deleteWarningRecordController
);
router.post("/one-click-check", requirePermission(warehousePermissions.auditRun), runOneClickCheckController);
router.get("/check-reports", requirePermission(auditReadPermissions), listCheckReportsController);
router.post("/monthly-action", requirePermission(monthlyManagePermissions), runMonthlyActionController);
router.get("/monthly-records/:id/report/preview", requirePermission(monthlyReadPermissions), getMonthlyReportPreviewController);
router.get("/monthly-records/:id/report", requirePermission(monthlyReadPermissions), downloadMonthlyReportController);
router.get("/monthly-records", requirePermission(monthlyReadPermissions), listMonthlyRecordsController);
router.get("/workflow-approvers", requirePermission(businessReadPermissionCodes), listWorkflowApproversController);
router.get("/:moduleKey/workflow", requireBusinessWorkflow, getModuleWorkflowController);
router.put("/:moduleKey/workflow", requireBusinessWorkflow, saveModuleWorkflowController);
router.get("/:moduleKey/export/file", requireBusinessRead, exportOrdersController);
router.get("/:moduleKey/print/templates", requireBusinessRead, getPrintTemplatesController);
router.post("/:moduleKey/print/templates", requireBusinessManage, createPrintTemplateController);
router.put("/:moduleKey/print/templates/:templateId", requireBusinessManage, updatePrintTemplateController);
router.patch("/:moduleKey/print/templates/:templateId/default", requireBusinessManage, setDefaultPrintTemplateController);
router.post("/:moduleKey/print", requireBusinessRead, printOrdersController);
router.get("/:moduleKey/template/file", requireBusinessRead, downloadTemplateController);

router.get("/:moduleKey", requireBusinessRead, listOrdersController);
router.get("/:moduleKey/:id", requireBusinessRead, getOrderDetailController);
router.post("/:moduleKey", requireBusinessManage, createOrderController);
router.put("/:moduleKey/:id", requireBusinessManage, updateOrderController);
router.delete("/:moduleKey/:id", requireBusinessManage, deleteOrderController);
router.patch("/:moduleKey/:id/submit", requireBusinessManage, submitOrderController);
router.patch("/:moduleKey/:id/approve", requireBusinessApprove, approveOrderController);
router.patch("/:moduleKey/:id/reject", requireBusinessApprove, rejectOrderController);
router.get("/:moduleKey/:id/timeline", requireBusinessRead, timelineController);

export default router;
