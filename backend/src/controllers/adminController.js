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
    res.status(201).json(success(await createUserService(req.body), "User created"));
  } catch (error) {
    next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    res.json(success(await updateUserService(req.params.id, req.body), "User updated"));
  } catch (error) {
    next(error);
  }
}

export async function setUserStatusController(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.params.id];
    res.json(success(await setUserStatusService(ids, req.body.status, req.body), "Status updated"));
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordController(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [req.params.id];
    res.json(success(await resetPasswordService(ids, req.body), "Password reset"));
  } catch (error) {
    next(error);
  }
}

export async function deleteUserController(req, res, next) {
  try {
    res.json(success(await deleteUserService(req.params.id, req.body), "User deleted"));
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
    res.status(201).json(success(await createOrganizationService(req.body), "Organization created"));
  } catch (error) {
    next(error);
  }
}

export async function updateOrganizationController(req, res, next) {
  try {
    res.json(success(await updateOrganizationService(req.params.id, req.body), "Organization updated"));
  } catch (error) {
    next(error);
  }
}

export async function deleteOrganizationController(req, res, next) {
  try {
    res.json(success(await deleteOrganizationService(req.params.id, req.body), "Organization deleted"));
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
    res.status(201).json(success(await createRoleService(req.body), "Role created"));
  } catch (error) {
    next(error);
  }
}

export async function updateRoleController(req, res, next) {
  try {
    res.json(success(await updateRoleService(req.params.id, req.body), "Role updated"));
  } catch (error) {
    next(error);
  }
}

export async function deleteRoleController(req, res, next) {
  try {
    res.json(success(await deleteRoleService(req.params.id, req.body), "Role deleted"));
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
    res.status(201).json(success(await createPermissionService(req.body), "Permission created"));
  } catch (error) {
    next(error);
  }
}

export async function updatePermissionController(req, res, next) {
  try {
    res.json(success(await updatePermissionService(req.params.id, req.body), "Permission updated"));
  } catch (error) {
    next(error);
  }
}

export async function deletePermissionController(req, res, next) {
  try {
    res.json(success(await deletePermissionService(req.params.id, req.body), "Permission deleted"));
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

