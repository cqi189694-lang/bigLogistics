import {
  changePasswordService,
  currentUserService,
  loginService,
  updateProfileService,
} from "../services/authService.js";
import { success } from "../utils/response.js";

export async function loginController(req, res, next) {
  try {
    res.json(success(await loginService(req.body), "登录成功"));
  } catch (error) {
    next(error);
  }
}

export async function currentUserController(req, res, next) {
  try {
    res.json(success(await currentUserService(req)));
  } catch (error) {
    next(error);
  }
}

export async function logoutController(req, res, next) {
  try {
    res.json(success(null, "已退出登录"));
  } catch (error) {
    next(error);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    res.json(success(await changePasswordService(req, req.body), "密码已修改"));
  } catch (error) {
    next(error);
  }
}

export async function updateProfileController(req, res, next) {
  try {
    res.json(success(await updateProfileService(req, req.body), "个人信息已更新"));
  } catch (error) {
    next(error);
  }
}
