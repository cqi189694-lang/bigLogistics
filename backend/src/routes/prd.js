import { Router } from "express";
import * as ctrl from "../controllers/prdController.js";

const router = Router();

router.get("/modules", ctrl.getModules);

router.get("/:moduleKey/records", ctrl.listRecords);
router.get("/:moduleKey/records/:id", ctrl.getRecord);
router.post("/:moduleKey/records", ctrl.createRecord);
router.put("/:moduleKey/records/:id", ctrl.updateRecord);
router.delete("/:moduleKey/records/:id", ctrl.deleteRecord);

router.patch("/:moduleKey/records/:id/enable", ctrl.enableRecord);
router.patch("/:moduleKey/records/:id/disable", ctrl.disableRecord);
router.patch("/:moduleKey/records/:id/submit", ctrl.submitRecord);
router.patch("/:moduleKey/records/:id/approve", ctrl.approveRecord);
router.patch("/:moduleKey/records/:id/reject", ctrl.rejectRecord);

router.patch("/users/records/:id/reset-password", ctrl.resetPassword);

router.get("/:moduleKey/export", ctrl.exportData);
router.post("/:moduleKey/print", ctrl.printData);

router.get("/:moduleKey/templates", ctrl.listTemplates);
router.post("/:moduleKey/templates", ctrl.createTemplate);
router.put("/:moduleKey/templates/:templateId", ctrl.updateTemplate);
router.delete("/:moduleKey/templates/:templateId", ctrl.deleteTemplate);
router.patch("/:moduleKey/templates/:templateId/default", ctrl.setDefaultTemplate);

router.get("/:moduleKey/workflow", ctrl.getWorkflow);
router.put("/:moduleKey/workflow", ctrl.setWorkflow);
router.post("/:moduleKey/operations/:operation", ctrl.specialOperation);

router.post("/report-center/query", ctrl.reportQuery);
router.post("/report-center/export", ctrl.reportExport);
router.post("/report-center/print", ctrl.reportPrint);
router.get("/report-center/logs", ctrl.reportLogs);
router.get("/report-center/preference", ctrl.reportPreference);

router.get("/warehouse-operations/one-click-check", ctrl.oneClickCheck);
router.post("/warehouse-operations/warning-scan", ctrl.stockWarningScan);

export default router;
