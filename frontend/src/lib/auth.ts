const TOKEN_KEY = "ttd_token";
const USER_KEY = "ttd_user";

export type SessionUser = { id: string; email: string; fullName: string; roles?: string[] };

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): SessionUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function setSession(token: string, user: SessionUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isSuperAdmin(user = getUser()) {
  return Boolean(user?.roles?.includes("SUPER_ADMIN"));
}
