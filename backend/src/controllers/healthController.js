import { success } from "../utils/response.js";
import { getDatabaseStatus } from "../database/init.js";

export function getHealth(req, res) {
  res.json(
    success({
      service: "biglogistics-backend",
      status: "healthy",
      time: new Date().toISOString(),
      database: getDatabaseStatus(),
    })
  );
}
