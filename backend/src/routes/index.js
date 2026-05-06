import { Router } from "express";
import adminRouter from "./admin.js";
import authRouter from "./auth.js";
import businessRouter from "./business.js";
import dashboardRouter from "./dashboard.js";
import healthRouter from "./health.js";
import printRouter from "./print.js";
import prdRouter from "./prd.js";
import usersRouter from "./users.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/admin", adminRouter);
router.use("/business", businessRouter);
router.use("/dashboard", dashboardRouter);
router.use("/health", healthRouter);
router.use("/print", printRouter);
router.use("/users", usersRouter);
router.use("/prd", prdRouter);

export default router;
