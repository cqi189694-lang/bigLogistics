import { Router } from "express";
import {
  createUserController,
  deleteUserController,
  getUserController,
  listUsersController,
  resetPasswordController,
  setUserStatusController,
  updateUserController,
} from "../controllers/userController.js";
import { requirePermission } from "../middleware/requirePermission.js";

const router = Router();

const userReadPermissions = ["sys:user:view", "sys:permission:assign"];

router.get("/", requirePermission(userReadPermissions), listUsersController);
router.get("/:id", requirePermission(userReadPermissions), getUserController);
router.post("/", requirePermission("sys:user:add"), createUserController);
router.put("/:id", requirePermission(["sys:user:edit", "sys:permission:assign"]), updateUserController);
router.patch("/:id/status", requirePermission("sys:user:edit"), setUserStatusController);
router.patch("/:id/reset-password", requirePermission("sys:user:reset-password"), resetPasswordController);
router.delete("/:id", requirePermission("sys:user:edit"), deleteUserController);

export default router;
