import { computed, ref } from "vue";
import { fetchCurrentUser, login, logout } from "../api/auth";

const TOKEN_KEY = "biglogistics_token";

const token = ref(localStorage.getItem(TOKEN_KEY) || "");
const currentUser = ref(null);
const authLoading = ref(false);

const isAuthenticated = computed(() => Boolean(token.value && currentUser.value));
const permissionCodes = computed(() => new Set(currentUser.value?.permissionCodes || []));
const isSuperAdmin = computed(() =>
  Boolean(currentUser.value?.roles?.some((role) => Number(role.id) === 1))
);

function setToken(value) {
  token.value = value || "";
  if (token.value) {
    localStorage.setItem(TOKEN_KEY, token.value);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function clearAuth() {
  setToken("");
  currentUser.value = null;
}

async function initAuth() {
  if (!token.value) return;
  authLoading.value = true;
  try {
    currentUser.value = await fetchCurrentUser();
  } catch (error) {
    clearAuth();
  } finally {
    authLoading.value = false;
  }
}

async function signIn(payload) {
  const data = await login(payload);
  setToken(data.token);
  currentUser.value = data.user;
  return data.user;
}

function setCurrentUser(user) {
  currentUser.value = user;
}

async function signOut() {
  try {
    if (token.value) await logout();
  } finally {
    clearAuth();
  }
}

function hasPermission(code) {
  if (!code) return true;
  return isSuperAdmin.value || permissionCodes.value.has(code);
}

export function useAuth() {
  return {
    authLoading,
    currentUser,
    hasPermission,
    initAuth,
    isAuthenticated,
    isSuperAdmin,
    permissionCodes,
    signIn,
    signOut,
    setCurrentUser,
    token,
  };
}
