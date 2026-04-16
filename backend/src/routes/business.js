import { Router } from "express";
import {
  approveOrderController,
  createOrderController,
  deleteOrderController,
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

const router = Router();

router.get("/overview", getOverviewController);
router.get("/logs", logsController);
router.get("/warning-configs", listWarningConfigsController);
router.post("/warning-configs", saveWarningConfigController);
router.delete("/warning-configs/:id", deleteWarningConfigController);
router.post("/warning-scan", runWarningScanController);
router.get("/warning-records", listWarningRecordsController);
router.patch("/warning-records/:id/handle", handleWarningRecordController);
router.post("/one-click-check", runOneClickCheckController);
router.get("/check-reports", listCheckReportsController);
router.post("/monthly-action", runMonthlyActionController);
router.get("/monthly-records", listMonthlyRecordsController);
router.get("/:moduleKey/workflow", getModuleWorkflowController);
router.put("/:moduleKey/workflow", saveModuleWorkflowController);
router.get("/:moduleKey/export/file", exportOrdersController);
router.get("/:moduleKey/print/templates", getPrintTemplatesController);
router.post("/:moduleKey/print", printOrdersController);
router.get("/:moduleKey/template/file", downloadTemplateController);

router.get("/:moduleKey", listOrdersController);
router.get("/:moduleKey/:id", getOrderDetailController);
router.post("/:moduleKey", createOrderController);
router.put("/:moduleKey/:id", updateOrderController);
router.delete("/:moduleKey/:id", deleteOrderController);
router.patch("/:moduleKey/:id/submit", submitOrderController);
router.patch("/:moduleKey/:id/approve", approveOrderController);
router.patch("/:moduleKey/:id/reject", rejectOrderController);
router.get("/:moduleKey/:id/timeline", timelineController);

export default router;
