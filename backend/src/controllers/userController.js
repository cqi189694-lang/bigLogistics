import {
  createUserService,
  deleteUserService,
  getUserDetail,
  getUsers,
  resetPasswordService,
  toggleUserStatusService,
  updateUserService,
} from "../services/userService.js";
import { success } from "../utils/response.js";

export async function listUsersController(req, res, next) {
  try {
    const users = await getUsers({
      keyword: req.query.keyword,
      status: req.query.status,
    });
    res.json(success(users));
  } catch (error) {
    next(error);
  }
}

export async function getUserController(req, res, next) {
  try {
    const user = await getUserDetail(req.params.id);
    res.json(success(user));
  } catch (error) {
    next(error);
  }
}

export async function createUserController(req, res, next) {
  try {
    const user = await createUserService(req.body);
    res.status(201).json(success(user, "User created"));
  } catch (error) {
    next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    const user = await updateUserService(req.params.id, req.body);
    res.json(success(user, "User updated"));
  } catch (error) {
    next(error);
  }
}

export async function setUserStatusController(req, res, next) {
  try {
    const user = await toggleUserStatusService(req.params.id, req.body.status);
    res.json(success(user, "Status updated"));
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordController(req, res, next) {
  try {
    const result = await resetPasswordService(req.params.id);
    res.json(success(result, "Password reset"));
  } catch (error) {
    next(error);
  }
}

export async function deleteUserController(req, res, next) {
  try {
    const user = await deleteUserService(req.params.id);
    res.json(success(user, "User deleted"));
  } catch (error) {
    next(error);
  }
}

