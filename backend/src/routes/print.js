import { Router } from "express";
import { logPrintController, previewPrintController } from "../controllers/printController.js";
import { requireAuth } from "../middleware/requirePermission.js";

const router = Router();

router.use(requireAuth());

router.post("/preview", previewPrintController);
router.post("/log", logPrintController);

export default router;
