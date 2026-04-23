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
import { requirePermission } from "../middleware/requirePermission.js";

const router = Router();

const userReadPermissions = ["sys:user:view", "sys:permission:assign", "sys:org:view", "sys:org:manage"];
const organizationReadPermissions = [
  "sys:org:view",
  "sys:org:manage",
  "sys:user:view",
  "sys:user:add",
  "sys:user:edit",
  "sys:permission:assign",
];
const roleReadPermissions = [
  "sys:role:view",
  "sys:role:manage",
  "sys:user:view",
  "sys:user:add",
  "sys:user:edit",
  "sys:permission:assign",
];
const permissionReadPermissions = ["sys:permission:view", "sys:permission:assign", "sys:role:manage"];

router.get("/overview", requirePermission(), getOverviewController);

router.get("/users", requirePermission(userReadPermissions), listUsersController);
router.patch("/users/batch/status", requirePermission("sys:user:edit"), setUserStatusController);
router.patch(
  "/users/batch/reset-password",
  requirePermission("sys:user:reset-password"),
  resetPasswordController
);
router.get("/users/:id", requirePermission(userReadPermissions), getUserController);
router.post("/users", requirePermission("sys:user:add"), createUserController);
router.put("/users/:id", requirePermission(["sys:user:edit", "sys:permission:assign"]), updateUserController);
router.patch("/users/:id/status", requirePermission("sys:user:edit"), setUserStatusController);
router.patch(
  "/users/:id/reset-password",
  requirePermission("sys:user:reset-password"),
  resetPasswordController
);
router.delete("/users/:id", requirePermission("sys:user:edit"), deleteUserController);

router.get("/organizations", requirePermission(organizationReadPermissions), listOrganizationsController);
router.get("/organizations/tree", requirePermission(organizationReadPermissions), getOrganizationTreeController);
router.post("/organizations", requirePermission("sys:org:manage"), createOrganizationController);
router.put("/organizations/:id", requirePermission("sys:org:manage"), updateOrganizationController);
router.delete("/organizations/:id", requirePermission("sys:org:manage"), deleteOrganizationController);

router.get("/roles", requirePermission(roleReadPermissions), listRolesController);
router.post("/roles", requirePermission("sys:role:manage"), createRoleController);
router.put("/roles/:id", requirePermission("sys:role:manage"), updateRoleController);
router.delete("/roles/:id", requirePermission("sys:role:manage"), deleteRoleController);

router.get("/permissions", requirePermission(permissionReadPermissions), listPermissionsController);
router.post("/permissions", requirePermission("sys:permission:assign"), createPermissionController);
router.put("/permissions/:id", requirePermission("sys:permission:assign"), updatePermissionController);
router.delete("/permissions/:id", requirePermission("sys:permission:assign"), deletePermissionController);

router.get("/logs", requirePermission("sys:log:view"), listLogsController);

export default router;
