import {
  createOrganizationService,
  createPermissionService,
  createRoleService,
  createUserService,
  deleteOrganizationService,
  deletePermissionService,
  deleteRoleService,
  deleteUserService,
  getAdminOverview,
  getOrganizationTreeService,
  getUserService,
  listLogsService,
  listOrganizationsService,
  listPermissionsService,
  listRolesService,
  listUsersService,
  resetPasswordService,
  setUserStatusService,
  updateOrganizationService,
  updatePermissionService,
  updateRoleService,
  updateUserService,
} from "../services/adminService.js";
import { success } from "../utils/response.js";

function buildActionPayload(req) {
  return {
    ...req.body,
    actorPermissionCodes: req.currentUser?.permissionCodes || [],
    ipAddress: req.ip,
    operator: req.currentUser?.username || "system",
  };
}

export async function getOverviewController(req, res, next) {
  try {
    res.json(success(await getAdminOverview()));
  } catch (error) {
    next(error);
  }
}

export async function listUsersController(req, res, next) {
  try {
    res.json(success(await listUsersService(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function getUserController(req, res, next) {
  try {
    res.json(success(await getUserService(req.params.id)));
  } catch (error) {
    next(error);
  }
}

export async function createUserController(req, res, next) {
  try {
    res.status(201).json(success(await createUserService(buildActionPayload(req)), "User created"));
  } catch (error) {
    next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    res.json(success(await updateUserService(req.params.id, buildActionPayload(req)), "User updated"));
  } catch (error) {
    next(error);
  }
}

export async function setUserStatusController(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.params.id];
    res.json(
      success(await setUserStatusService(ids, req.body.status, buildActionPayload(req)), "Status updated")
    );
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordController(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.params.id];
    res.json(success(await resetPasswordService(ids, buildActionPayload(req)), "Password reset"));
  } catch (error) {
    next(error);
  }
}

export async function deleteUserController(req, res, next) {
  try {
    res.json(success(await deleteUserService(req.params.id, buildActionPayload(req)), "User deleted"));
  } catch (error) {
    next(error);
  }
}

export async function listOrganizationsController(req, res, next) {
  try {
    res.json(success(await listOrganizationsService(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function getOrganizationTreeController(req, res, next) {
  try {
    res.json(success(await getOrganizationTreeService()));
  } catch (error) {
    next(error);
  }
}

export async function createOrganizationController(req, res, next) {
  try {
    res
      .status(201)
      .json(success(await createOrganizationService(buildActionPayload(req)), "Organization created"));
  } catch (error) {
    next(error);
  }
}

export async function updateOrganizationController(req, res, next) {
  try {
    res.json(
      success(await updateOrganizationService(req.params.id, buildActionPayload(req)), "Organization updated")
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteOrganizationController(req, res, next) {
  try {
    res.json(
      success(await deleteOrganizationService(req.params.id, buildActionPayload(req)), "Organization deleted")
    );
  } catch (error) {
    next(error);
  }
}

export async function listRolesController(req, res, next) {
  try {
    res.json(success(await listRolesService(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function createRoleController(req, res, next) {
  try {
    res.status(201).json(success(await createRoleService(buildActionPayload(req)), "Role created"));
  } catch (error) {
    next(error);
  }
}

export async function updateRoleController(req, res, next) {
  try {
    res.json(success(await updateRoleService(req.params.id, buildActionPayload(req)), "Role updated"));
  } catch (error) {
    next(error);
  }
}

export async function deleteRoleController(req, res, next) {
  try {
    res.json(success(await deleteRoleService(req.params.id, buildActionPayload(req)), "Role deleted"));
  } catch (error) {
    next(error);
  }
}

export async function listPermissionsController(req, res, next) {
  try {
    res.json(success(await listPermissionsService(req.query)));
  } catch (error) {
    next(error);
  }
}

export async function createPermissionController(req, res, next) {
  try {
    res.status(201).json(success(await createPermissionService(buildActionPayload(req)), "Permission created"));
  } catch (error) {
    next(error);
  }
}

export async function updatePermissionController(req, res, next) {
  try {
    res.json(
      success(await updatePermissionService(req.params.id, buildActionPayload(req)), "Permission updated")
    );
  } catch (error) {
    next(error);
  }
}

export async function deletePermissionController(req, res, next) {
  try {
    res.json(
      success(await deletePermissionService(req.params.id, buildActionPayload(req)), "Permission deleted")
    );
  } catch (error) {
    next(error);
  }
}

export async function listLogsController(req, res, next) {
  try {
    res.json(success(await listLogsService(req.query)));
  } catch (error) {
    next(error);
  }
}
