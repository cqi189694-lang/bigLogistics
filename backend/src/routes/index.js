import { Router } from "express";
import adminRouter from "./admin.js";
import businessRouter from "./business.js";
import healthRouter from "./health.js";
import prdRouter from "./prd.js";
import usersRouter from "./users.js";

const router = Router();

router.use("/admin", adminRouter);
router.use("/business", businessRouter);
router.use("/health", healthRouter);
router.use("/users", usersRouter);
router.use("/prd", prdRouter);

export default router;
