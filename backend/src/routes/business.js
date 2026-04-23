import { Router } from "express";
import {
  approveOrderController,
  createOrderController,
  deleteOrderController,
  deleteWarningRecordController,
  downloadTemplateController,
  deleteWarningConfigController,
  exportOrdersController,
  getPrintTemplatesController,
  getModuleWorkflowController,
  getOrderDetailController,
  getOverviewController,
  listOrdersController,
  listCheckReportsController,
  listMonthlyRecordsController,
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
  timelineController,
  updateOrderController,
  handleWarningRecordController,
} from "../controllers/businessController.js";
import {
  businessModulePermissions,
  businessReadPermissionCodes,
} from "../config/businessPermissions.js";
import { requirePermission } from "../middleware/requirePermission.js";

const router = Router();
const warehousePermissionCode = "sys:data:warehouse:wh01";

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
const overviewReadPermissions = [...businessReadPermissionCodes, warehousePermissionCode];

router.get("/overview", requirePermission(overviewReadPermissions), getOverviewController);
router.get("/logs", requirePermission(overviewReadPermissions), logsController);
router.get("/warning-configs", requirePermission(warehousePermissionCode), listWarningConfigsController);
router.post("/warning-configs", requirePermission(warehousePermissionCode), saveWarningConfigController);
router.delete("/warning-configs/:id", requirePermission(warehousePermissionCode), deleteWarningConfigController);
router.post("/warning-scan", requirePermission(warehousePermissionCode), runWarningScanController);
router.get("/warning-records", requirePermission(warehousePermissionCode), listWarningRecordsController);
router.patch(
  "/warning-records/:id/handle",
  requirePermission(warehousePermissionCode),
  handleWarningRecordController
);
router.delete(
  "/warning-records/:id",
  requirePermission(warehousePermissionCode),
  deleteWarningRecordController
);
router.post("/one-click-check", requirePermission(warehousePermissionCode), runOneClickCheckController);
router.get("/check-reports", requirePermission(warehousePermissionCode), listCheckReportsController);
router.post("/monthly-action", requirePermission(warehousePermissionCode), runMonthlyActionController);
router.get("/monthly-records", requirePermission(warehousePermissionCode), listMonthlyRecordsController);
router.get("/:moduleKey/workflow", requireBusinessWorkflow, getModuleWorkflowController);
router.put("/:moduleKey/workflow", requireBusinessWorkflow, saveModuleWorkflowController);
router.get("/:moduleKey/export/file", requireBusinessRead, exportOrdersController);
router.get("/:moduleKey/print/templates", requireBusinessRead, getPrintTemplatesController);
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
