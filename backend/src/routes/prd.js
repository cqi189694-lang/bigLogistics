import { Router } from "express";
import * as ctrl from "../controllers/prdController.js";
import { requireAuth, requirePermission } from "../middleware/requirePermission.js";
import { masterDataModulePermissions } from "../config/masterDataPermissions.js";
import { reportPermissionGroups } from "../config/reportPermissions.js";
import { warehousePermissions, warehouseReadPermissionCodes } from "../config/warehousePermissions.js";

const router = Router();

const systemModulePermissions = {
  users: ["sys:user:view", "sys:permission:assign"],
  organizations: ["sys:org:manage", "sys:permission:assign"],
  roles: ["sys:role:manage", "sys:permission:assign"],
  permissions: ["sys:permission:assign"],
};

const warehouseModules = new Set([
  "requisitions",
  "stock-in-orders",
  "stock-out-orders",
  "stock-check-orders",
  "return-orders",
  "loss-orders",
  "overflow-orders",
  "warehouse-operations",
  "stock-warning-records",
]);

function isReadOnlyModuleRequest(req) {
  const method = String(req.method || "").toUpperCase();
  const path = req.path || req.originalUrl || "";

  if (method === "GET") {
    if (/\/templates$/.test(path)) return false;
    return true;
  }

  return method === "POST" && /\/print$/.test(path);
}

function modulePermission(req, res, next) {
  const moduleKey = req.params.moduleKey;
  const masterPermission = masterDataModulePermissions[moduleKey];
  const reportPermission = (() => {
    if (moduleKey !== "report-center") return null;
    const method = String(req.method || "").toUpperCase();
    const path = req.path || req.originalUrl || "";
    if (/\/templates/.test(path)) {
      if (method === "GET") return reportPermissionGroups.templateRead;
      if (["POST", "PUT"].includes(method)) return reportPermissionGroups.templateDesign;
      return reportPermissionGroups.templateWrite;
    }
    if (/\/print$/.test(path)) return reportPermissionGroups.print;
    if (method === "GET") return reportPermissionGroups.query;
    return reportPermissionGroups.templateWrite;
  })();
  const permissionCodes =
    systemModulePermissions[moduleKey] ||
    reportPermission ||
    (moduleKey === "purchase-orders" ? ["sys:biz:purchase:view", "sys:biz:purchase:manage"] : null) ||
    (masterPermission
      ? isReadOnlyModuleRequest(req)
        ? [masterPermission.view, masterPermission.manage]
        : [masterPermission.manage]
      : null) ||
    (warehouseModules.has(moduleKey) ? warehouseReadPermissionCodes : null);

  if (!permissionCodes) {
    const error = new Error("未配置模块权限，拒绝访问");
    error.status = 403;
    next(error);
    return;
  }

  return requirePermission(permissionCodes)(req, res, next);
}

router.use(requireAuth());

router.get("/modules", ctrl.getModules);

router.post("/report-center/query", requirePermission(reportPermissionGroups.query), ctrl.reportQuery);
router.post("/report-center/export", requirePermission(reportPermissionGroups.export), ctrl.reportExport);
router.post("/report-center/print", requirePermission(reportPermissionGroups.print), ctrl.reportPrint);
router.post("/report-center/preview", requirePermission(reportPermissionGroups.templateDesign), ctrl.reportPreview);
router.get("/report-center/logs", requirePermission(reportPermissionGroups.logView), ctrl.reportLogs);
router.get("/report-center/preference", requirePermission(reportPermissionGroups.query), ctrl.reportPreference);

router.get("/warehouse-operations/one-click-check", requirePermission(warehousePermissions.auditRun), ctrl.oneClickCheck);
router.post("/warehouse-operations/warning-scan", requirePermission(warehousePermissions.warningScan), ctrl.stockWarningScan);

router.patch("/users/records/:id/reset-password", requirePermission("sys:user:reset-password"), ctrl.resetPassword);

router.get("/:moduleKey/records", modulePermission, ctrl.listRecords);
router.get("/:moduleKey/records/:id", modulePermission, ctrl.getRecord);
router.post("/:moduleKey/records", modulePermission, ctrl.createRecord);
router.put("/:moduleKey/records/:id", modulePermission, ctrl.updateRecord);
router.delete("/:moduleKey/records/:id", modulePermission, ctrl.deleteRecord);

router.patch("/:moduleKey/records/:id/enable", modulePermission, ctrl.enableRecord);
router.patch("/:moduleKey/records/:id/disable", modulePermission, ctrl.disableRecord);
router.patch("/:moduleKey/records/:id/submit", modulePermission, ctrl.submitRecord);
router.patch("/:moduleKey/records/:id/approve", modulePermission, ctrl.approveRecord);
router.patch("/:moduleKey/records/:id/reject", modulePermission, ctrl.rejectRecord);

router.get("/:moduleKey/export", modulePermission, ctrl.exportData);
router.post("/:moduleKey/print", modulePermission, ctrl.printData);

router.get("/:moduleKey/templates", modulePermission, ctrl.listTemplates);
router.post("/:moduleKey/templates", modulePermission, ctrl.createTemplate);
router.put("/:moduleKey/templates/:templateId", modulePermission, ctrl.updateTemplate);
router.delete("/:moduleKey/templates/:templateId", modulePermission, ctrl.deleteTemplate);
router.patch("/:moduleKey/templates/:templateId/default", modulePermission, ctrl.setDefaultTemplate);

router.get("/:moduleKey/workflow", modulePermission, ctrl.getWorkflow);
router.put("/:moduleKey/workflow", requirePermission("sys:permission:assign"), ctrl.setWorkflow);
router.post("/:moduleKey/operations/:operation", modulePermission, ctrl.specialOperation);

export default router;
