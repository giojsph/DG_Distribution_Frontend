import api, { TOKEN_KEY } from "../lib/api";
import { decodeToken, getRoleFromPayload } from "../utils/decodeToken";

/**
 * Authenticate and persist the access token. The refresh token comes
 * back as an HTTP-only cookie set by the backend — JS can't read it,
 * and that's the point (XSS-safe). The browser stores the cookie
 * automatically and ships it on every request because the axios
 * instance has `withCredentials: true`.
 *
 * Tolerant reader for the access token field name.
 */
export async function login(email, password) {
  const { data } = await api.post("/api/auth/login", { email, password });

  const access =
    data?.accessToken ??
    data?.access_token ??
    data?.token ??
    data?.data?.accessToken ??
    data?.data?.access_token ??
    data?.data?.token ??
    null;

  if (access) localStorage.setItem(TOKEN_KEY, access);
  return data;
}

/**
 * Manually trigger a refresh. The response interceptor in `lib/api.js`
 * also handles this automatically on 401, so callers rarely need this.
 * The refresh-token cookie rides along on the request automatically.
 */
export async function refreshAccessToken() {
  const { data } = await api.post("/api/auth/refresh", {}, {
    _skipAuthRefresh: true,
  });
  const next =
    data?.accessToken ?? data?.access_token ?? data?.token ?? null;
  if (next) localStorage.setItem(TOKEN_KEY, next);
  return next;
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  // The HTTP-only refresh cookie is cleared by the backend (typically
  // on a /api/auth/logout call). If your backend doesn't expose one,
  // this client-side logout still kills the session because the access
  // token is gone — the cookie alone can't authenticate any non-refresh
  // endpoint.
  window.location.href = "/login";
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCurrentUser() {
  const token = getToken();
  if (!token) return null;
  const payload = decodeToken(token);
  if (!payload) return null;
  return {
    // Our backend's JWT payload is { user_id, role, isActivate } — no id/sub/
    // userId, and notably no email or name. The other keys are kept as
    // fallbacks in case that ever changes or another backend is swapped in.
    id: payload.user_id || payload.id || payload.sub || payload.userId || null,
    email: payload.email || null,
    name: payload.name || null,
    role: getRoleFromPayload(payload),
    raw: payload,
  };
}

export function getCurrentRole() {
  return getCurrentUser()?.role || null;
}

export function hasRole(...roles) {
  const current = getCurrentRole();
  return !!current && roles.includes(current);
}

export function isAuthenticated() {
  const token = getToken();
  if (!token) return false;
  // If token decodes cleanly (including non-expired), keep the session.
  // If it can't be decoded, still allow auth — backend will reject bad tokens via 401 interceptor.
  return !!token;
}
