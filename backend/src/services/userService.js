import {
  createUserService as createAdminUserService,
  deleteUserService as deleteAdminUserService,
  getUserService,
  listUsersService,
  resetPasswordService as resetAdminPasswordService,
  setUserStatusService,
  updateUserService as updateAdminUserService,
} from "./adminService.js";

export async function getUsers(filters) {
  return listUsersService(filters);
}

export async function getUserDetail(id) {
  return getUserService(id);
}

export async function createUserService(payload) {
  return createAdminUserService(payload);
}

export async function updateUserService(id, payload) {
  return updateAdminUserService(id, payload);
}

export async function toggleUserStatusService(id, status) {
  const [result] = await setUserStatusService([id], status);
  return result;
}

export async function resetPasswordService(id) {
  return resetAdminPasswordService([id]);
}

export async function deleteUserService(id) {
  return deleteAdminUserService(id);
}

