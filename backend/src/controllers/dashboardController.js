import { getDashboardOverview } from "../services/dashboardService.js";
import { success } from "../utils/response.js";

export async function getDashboardOverviewController(req, res, next) {
  try {
    const ipAddress = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip;
    const data = await getDashboardOverview({
      range: req.query.range,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      ipAddress,
      currentUser: req.currentUser,
    });
    res.json(success(data));
  } catch (error) {
    next(error);
  }
}
