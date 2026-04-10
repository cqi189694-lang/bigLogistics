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

const router = Router();

router.get("/", listUsersController);
router.get("/:id", getUserController);
router.post("/", createUserController);
router.put("/:id", updateUserController);
router.patch("/:id/status", setUserStatusController);
router.patch("/:id/reset-password", resetPasswordController);
router.delete("/:id", deleteUserController);

export default router;

