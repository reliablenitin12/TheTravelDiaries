import { useSyncExternalStore } from "react";

const TOKEN_KEY = "ttd_token";
const USER_KEY = "ttd_user";
const SESSION_EVENT = "ttd-session";

export type SessionUser = { id: string; email: string; fullName: string; roles?: string[] };

let cachedRaw: string | null | undefined;
let cachedUser: SessionUser | null = null;

function migrateLegacySession() {
  if (sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(USER_KEY)) return;
  const token = localStorage.getItem(TOKEN_KEY);
  const user = localStorage.getItem(USER_KEY);
  if (!token && !user) return;
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  if (user) sessionStorage.setItem(USER_KEY, user);
}

function emitSessionChange() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function getToken() {
  migrateLegacySession();
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getUser(): SessionUser | null {
  migrateLegacySession();
  const raw = sessionStorage.getItem(USER_KEY);
  if (raw === cachedRaw) return cachedUser;
  cachedRaw = raw;
  if (!raw) {
    cachedUser = null;
    return null;
  }
  try {
    cachedUser = JSON.parse(raw) as SessionUser;
  } catch {
    cachedUser = null;
  }
  return cachedUser;
}

export function setSession(token: string, user: SessionUser) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  cachedRaw = undefined;
  emitSessionChange();
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  cachedRaw = undefined;
  cachedUser = null;
  emitSessionChange();
}

export function isSuperAdmin(user = getUser()) {
  return Boolean(user?.roles?.includes("SUPER_ADMIN"));
}

function subscribeSession(onStoreChange: () => void) {
  window.addEventListener(SESSION_EVENT, onStoreChange);
  return () => window.removeEventListener(SESSION_EVENT, onStoreChange);
}

export function useSession() {
  return useSyncExternalStore(subscribeSession, getUser, () => null);
}
