import { Router } from "express";
import {
  changePasswordController,
  currentUserController,
  loginController,
  logoutController,
  updateProfileController,
} from "../controllers/authController.js";

const router = Router();

router.post("/login", loginController);
router.get("/me", currentUserController);
router.put("/profile", updateProfileController);
router.put("/password", changePasswordController);
router.post("/logout", logoutController);

export default router;
