import { fail } from "../utils/response.js";

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  const details = err.details || null;

  if (status >= 500) {
    console.error("[ERROR]", err);
  }

  res.status(status).json(fail(message, status, details));
}

