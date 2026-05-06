import { recordPrintLog, previewPrint } from "../services/corePrintService.js";
import { success } from "../utils/response.js";

function buildRequestMeta(req) {
  const forwarded = req.headers["x-forwarded-for"];
  return {
    ipAddress: Array.isArray(forwarded) ? forwarded[0] : String(forwarded || req.ip || "127.0.0.1").split(",")[0].trim(),
    userAgent: req.headers["user-agent"] || "",
  };
}

export async function previewPrintController(req, res, next) {
  try {
    const data = await previewPrint(req.body, req.currentUser);
    res.json(success(data, "print preview generated"));
  } catch (error) {
    next(error);
  }
}

export async function logPrintController(req, res, next) {
  try {
    const data = await recordPrintLog(req.body, req.currentUser, buildRequestMeta(req));
    res.status(202).json(success(data, "print log recorded"));
  } catch (error) {
    next(error);
  }
}
