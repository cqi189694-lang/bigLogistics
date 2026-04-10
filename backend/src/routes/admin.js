import { Router } from "express";
import {
  createOrganizationController,
  createPermissionController,
  createRoleController,
  createUserController,
  deleteOrganizationController,
  deletePermissionController,
  deleteRoleController,
  deleteUserController,
  getOrganizationTreeController,
  getOverviewController,
  getUserController,
  listLogsController,
  listOrganizationsController,
  listPermissionsController,
  listRolesController,
  listUsersController,
  resetPasswordController,
  setUserStatusController,
  updateOrganizationController,
  updatePermissionController,
  updateRoleController,
  updateUserController,
} from "../controllers/adminController.js";

const router = Router();

router.get("/overview", getOverviewController);

router.get("/users", listUsersController);
router.patch("/users/batch/status", setUserStatusController);
router.patch("/users/batch/reset-password", resetPasswordController);
router.get("/users/:id", getUserController);
router.post("/users", createUserController);
router.put("/users/:id", updateUserController);
router.patch("/users/:id/status", setUserStatusController);
router.patch("/users/:id/reset-password", resetPasswordController);
router.delete("/users/:id", deleteUserController);

router.get("/organizations", listOrganizationsController);
router.get("/organizations/tree", getOrganizationTreeController);
router.post("/organizations", createOrganizationController);
router.put("/organizations/:id", updateOrganizationController);
router.delete("/organizations/:id", deleteOrganizationController);

router.get("/roles", listRolesController);
router.post("/roles", createRoleController);
router.put("/roles/:id", updateRoleController);
router.delete("/roles/:id", deleteRoleController);

router.get("/permissions", listPermissionsController);
router.post("/permissions", createPermissionController);
router.put("/permissions/:id", updatePermissionController);
router.delete("/permissions/:id", deletePermissionController);

router.get("/logs", listLogsController);

export default router;
