import {
  approveOrder,
  createPrintTemplate,
  createOrder,
  deleteOrder,
  deleteWarningConfig,
  downloadMonthlyReport,
  downloadTemplate,
  exportOrders,
  getBusinessLogs,
  getCurrentStockQuantity,
  getBusinessOverview,
  getMonthlyReportPreview,
  getModuleWorkflow,
  getOrderDetail,
  listWarehouseStockMaterials,
  getPrintTemplates,
  getOrderTimeline,
  listWorkflowApprovers,
  deleteWarningRecord,
  handleWarningRecord,
  listOrders,
  listCheckReports,
  listMonthlyRecords,
  listWarningConfigs,
  listWarningRecords,
  rejectOrder,
  runMonthlyAction,
  runOneClickCheck,
  runWarningScan,
  saveModuleWorkflow,
  saveWarningConfig,
  setDefaultPrintTemplate,
  printOrders,
  submitOrder,
  updatePrintTemplate,
  updateOrder,
} from "../services/businessService.js";
import { success } from "../utils/response.js";

function sendAttachment(res, file) {
  res.setHeader("Content-Type", file.contentType || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${file.fileName}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`
  );
  res.send(file.content);
}

export async function getOverviewController(req, res, next) {
  try {
    res.json(success(await getBusinessOverview(req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function getCurrentStockController(req, res, next) {
  try {
    res.json(success(await getCurrentStockQuantity(req.query, req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function listWarehouseStockMaterialsController(req, res, next) {
  try {
    res.json(success(await listWarehouseStockMaterials(req.query, req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function listOrdersController(req, res, next) {
  try {
    res.json(success(await listOrders(req.params.moduleKey, req.query)));
  } catch (error) {
    next(error);
  }
}

export async function getOrderDetailController(req, res, next) {
  try {
    res.json(success(await getOrderDetail(req.params.moduleKey, req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function getModuleWorkflowController(req, res, next) {
  try {
    res.json(success(await getModuleWorkflow(req.params.moduleKey)));
  } catch (error) {
    next(error);
  }
}

export async function listWorkflowApproversController(req, res, next) {
  try {
    res.json(success(await listWorkflowApprovers(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function saveModuleWorkflowController(req, res, next) {
  try {
    res.json(success(await saveModuleWorkflow(req.params.moduleKey, req.body.workflow), "workflow saved"));
  } catch (error) {
    next(error);
  }
}

export async function createOrderController(req, res, next) {
  try {
    res.status(201).json(success(await createOrder(req.params.moduleKey, req.body, req.currentUser), "created"));
  } catch (error) {
    next(error);
  }
}

export async function updateOrderController(req, res, next) {
  try {
    res.json(success(await updateOrder(req.params.moduleKey, req.params.id, req.body, req.currentUser), "updated"));
  } catch (error) {
    next(error);
  }
}

export async function deleteOrderController(req, res, next) {
  try {
    res.json(success(await deleteOrder(req.params.moduleKey, req.params.id, req.currentUser), "deleted"));
  } catch (error) {
    next(error);
  }
}

export async function submitOrderController(req, res, next) {
  try {
    res.json(success(await submitOrder(req.params.moduleKey, req.params.id, req.body, req.currentUser), "submitted"));
  } catch (error) {
    next(error);
  }
}

export async function approveOrderController(req, res, next) {
  try {
    res.json(success(await approveOrder(req.params.moduleKey, req.params.id, req.body, req.currentUser), "approved"));
  } catch (error) {
    next(error);
  }
}

export async function rejectOrderController(req, res, next) {
  try {
    res.json(success(await rejectOrder(req.params.moduleKey, req.params.id, req.body, req.currentUser), "rejected"));
  } catch (error) {
    next(error);
  }
}

export async function timelineController(req, res, next) {
  try {
    res.json(success(await getOrderTimeline(req.params.moduleKey, req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function exportOrdersController(req, res, next) {
  try {
    sendAttachment(res, await exportOrders(req.params.moduleKey, req.query));
  } catch (error) {
    next(error);
  }
}

export async function getPrintTemplatesController(req, res, next) {
  try {
    res.json(success(await getPrintTemplates(req.params.moduleKey)));
  } catch (error) {
    next(error);
  }
}

export async function createPrintTemplateController(req, res, next) {
  try {
    const payload = { ...req.body, createUser: req.currentUser?.username || req.body?.createUser };
    res.status(201).json(success(await createPrintTemplate(req.params.moduleKey, payload), "template created"));
  } catch (error) {
    next(error);
  }
}

export async function updatePrintTemplateController(req, res, next) {
  try {
    const payload = { ...req.body, createUser: req.currentUser?.username || req.body?.createUser };
    res.json(success(await updatePrintTemplate(req.params.moduleKey, req.params.templateId, payload), "template updated"));
  } catch (error) {
    next(error);
  }
}

export async function setDefaultPrintTemplateController(req, res, next) {
  try {
    res.json(success(await setDefaultPrintTemplate(req.params.moduleKey, req.params.templateId), "default template updated"));
  } catch (error) {
    next(error);
  }
}

export async function printOrdersController(req, res, next) {
  try {
    res.json(success(await printOrders(req.params.moduleKey, req.body), "print preview generated"));
  } catch (error) {
    next(error);
  }
}

export async function downloadTemplateController(req, res, next) {
  try {
    sendAttachment(res, await downloadTemplate(req.params.moduleKey, req.query));
  } catch (error) {
    next(error);
  }
}

export async function logsController(req, res, next) {
  try {
    res.json(success(await getBusinessLogs(req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function listWarningConfigsController(req, res, next) {
  try {
    res.json(success(await listWarningConfigs(req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function saveWarningConfigController(req, res, next) {
  try {
    res.json(success(await saveWarningConfig(req.body, req.currentUser), "warning config saved"));
  } catch (error) {
    next(error);
  }
}

export async function deleteWarningConfigController(req, res, next) {
  try {
    res.json(success(await deleteWarningConfig(req.params.id, req.currentUser), "warning config deleted"));
  } catch (error) {
    next(error);
  }
}

export async function runWarningScanController(req, res, next) {
  try {
    res.json(success(await runWarningScan({ actor: req.currentUser?.username || "system", source: "manual" }, req.currentUser), "warning scan completed"));
  } catch (error) {
    next(error);
  }
}

export async function listWarningRecordsController(req, res, next) {
  try {
    res.json(success(await listWarningRecords(req.query, req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function handleWarningRecordController(req, res, next) {
  try {
    res.json(success(await handleWarningRecord(req.params.id, req.body, req.currentUser), "warning handled"));
  } catch (error) {
    next(error);
  }
}

export async function deleteWarningRecordController(req, res, next) {
  try {
    res.json(success(await deleteWarningRecord(req.params.id, req.currentUser), "warning deleted"));
  } catch (error) {
    next(error);
  }
}

export async function runOneClickCheckController(req, res, next) {
  try {
    res.json(success(await runOneClickCheck(req.body, req.currentUser), "check completed"));
  } catch (error) {
    next(error);
  }
}

export async function listCheckReportsController(req, res, next) {
  try {
    res.json(success(await listCheckReports(req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function runMonthlyActionController(req, res, next) {
  try {
    res.json(success(await runMonthlyAction(req.body, req.currentUser), "monthly action completed"));
  } catch (error) {
    next(error);
  }
}

export async function listMonthlyRecordsController(req, res, next) {
  try {
    res.json(success(await listMonthlyRecords(req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function getMonthlyReportPreviewController(req, res, next) {
  try {
    res.json(success(await getMonthlyReportPreview(req.params.id, req.currentUser)));
  } catch (error) {
    next(error);
  }
}

export async function downloadMonthlyReportController(req, res, next) {
  try {
    const report = await downloadMonthlyReport(req.params.id, req.currentUser);
    res.download(report.filePath, report.fileName);
  } catch (error) {
    next(error);
  }
}
