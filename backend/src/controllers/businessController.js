import {
  approveOrder,
  createOrder,
  deleteOrder,
  deleteWarningConfig,
  downloadMonthlyReport,
  downloadTemplate,
  exportOrders,
  getBusinessLogs,
  getBusinessOverview,
  getModuleWorkflow,
  getOrderDetail,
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
  printOrders,
  submitOrder,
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
    res.json(success(await getBusinessOverview()));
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
    res.json(success(await getBusinessLogs()));
  } catch (error) {
    next(error);
  }
}

export async function listWarningConfigsController(req, res, next) {
  try {
    res.json(success(await listWarningConfigs()));
  } catch (error) {
    next(error);
  }
}

export async function saveWarningConfigController(req, res, next) {
  try {
    res.json(success(await saveWarningConfig(req.body), "warning config saved"));
  } catch (error) {
    next(error);
  }
}

export async function deleteWarningConfigController(req, res, next) {
  try {
    res.json(success(await deleteWarningConfig(req.params.id), "warning config deleted"));
  } catch (error) {
    next(error);
  }
}

export async function runWarningScanController(req, res, next) {
  try {
    res.json(success(await runWarningScan({ actor: req.currentUser?.username || "system", source: "manual" }), "warning scan completed"));
  } catch (error) {
    next(error);
  }
}

export async function listWarningRecordsController(req, res, next) {
  try {
    res.json(success(await listWarningRecords(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function handleWarningRecordController(req, res, next) {
  try {
    res.json(success(await handleWarningRecord(req.params.id, req.body), "warning handled"));
  } catch (error) {
    next(error);
  }
}

export async function deleteWarningRecordController(req, res, next) {
  try {
    res.json(success(await deleteWarningRecord(req.params.id), "warning deleted"));
  } catch (error) {
    next(error);
  }
}

export async function runOneClickCheckController(req, res, next) {
  try {
    res.json(success(await runOneClickCheck(req.body), "check completed"));
  } catch (error) {
    next(error);
  }
}

export async function listCheckReportsController(req, res, next) {
  try {
    res.json(success(await listCheckReports()));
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
    res.json(success(await listMonthlyRecords()));
  } catch (error) {
    next(error);
  }
}

export async function downloadMonthlyReportController(req, res, next) {
  try {
    const report = await downloadMonthlyReport(req.params.id);
    res.download(report.filePath, report.fileName);
  } catch (error) {
    next(error);
  }
}
