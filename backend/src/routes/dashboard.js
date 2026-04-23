import { Router } from "express";
import { getDashboardOverviewController } from "../controllers/dashboardController.js";
import { requireAuth } from "../middleware/requirePermission.js";

const router = Router();

router.use(requireAuth());

router.get("/overview", getDashboardOverviewController);

export default router;
