import { env } from "../config/env.js";
import { scanWorkflowTimeoutReminders } from "../services/workflowTimeoutReminderService.js";

let timer = null;
let running = false;

async function runOnce() {
  if (running) return;
  running = true;
  try {
    const result = await scanWorkflowTimeoutReminders();
    if (result.remindedCount > 0) {
      console.log(`[workflow-timeout-reminder] reminded ${result.remindedCount} pending approval(s)`);
    }
  } catch (error) {
    console.error("[workflow-timeout-reminder] scan failed:", error);
  } finally {
    running = false;
  }
}

export function startWorkflowTimeoutReminderJob() {
  if (!env.workflowReminder.enabled || timer) return;
  const intervalMinutes = Number.isFinite(env.workflowReminder.intervalMinutes)
    ? Math.max(env.workflowReminder.intervalMinutes, 1)
    : 10;
  const intervalMs = intervalMinutes * 60 * 1000;

  timer = setInterval(runOnce, intervalMs);
  setTimeout(runOnce, 10 * 1000);
  console.log(`[workflow-timeout-reminder] started, interval=${intervalMinutes}m`);
}

export function stopWorkflowTimeoutReminderJob() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}

