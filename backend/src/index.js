import { createServer } from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import { initDatabase } from "./database/init.js";
import { startWorkflowTimeoutReminderJob } from "./jobs/workflowTimeoutReminderJob.js";
import { startStockWarningScanJob } from "./jobs/stockWarningScanJob.js";

function handleServerError(error) {
  if (error?.code === "EADDRINUSE") {
    console.error(
      [
        `Backend failed to start: port ${env.port} is already in use.`,
        "Stop the existing process or set PORT to another value in backend/.env.",
        "If you change the backend port, update the frontend API target or dev proxy as well.",
      ].join("\n")
    );
    process.exit(1);
    return;
  }

  console.error("Backend failed to start:", error);
  process.exit(1);
}

async function start() {
  await initDatabase();
  const server = createServer(app);

  server.once("error", handleServerError);
  server.listen(env.port, () => {
    console.log(`Backend running on http://127.0.0.1:${env.port}`);
    startWorkflowTimeoutReminderJob();
    startStockWarningScanJob();
  });
}

start().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exit(1);
});
