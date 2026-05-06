import { env } from "../config/env.js";
import { runWarningScanDirect } from "../services/businessDirectService.js";

let timer = null;
let running = false;

async function runOnce() {
  if (running) return;
  running = true;
  try {
    const records = await runWarningScanDirect({ actor: "system", source: "scheduler" });
    if (records.length > 0) {
      console.log(`[stock-warning-scan] active warning record(s): ${records.length}`);
    }
  } catch (error) {
    console.error("[stock-warning-scan] scan failed:", error);
  } finally {
    running = false;
  }
}

export function startStockWarningScanJob() {
  if (!env.stockWarningScan.enabled || timer) return;
  const intervalMinutes = Number.isFinite(env.stockWarningScan.intervalMinutes)
    ? Math.max(env.stockWarningScan.intervalMinutes, 1)
    : 30;
  const intervalMs = intervalMinutes * 60 * 1000;

  timer = setInterval(runOnce, intervalMs);
  setTimeout(runOnce, 30 * 1000);
  console.log(`[stock-warning-scan] started, interval=${intervalMinutes}m`);
}

export function stopStockWarningScanJob() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}
