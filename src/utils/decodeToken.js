/**
 * Decode a JWT token payload without verifying the signature.
 * Signature verification is the backend's responsibility — the frontend
 * only needs the claims to drive UI state (role-based rendering, etc.).
 *
 * Returns the decoded payload object, or null if the token is malformed.
 *
 * Note: this function does NOT check `exp`. Expiry is authoritative on the
 * backend — it will return 401 on truly expired tokens, and the Axios
 * interceptor clears the session and redirects. Checking `exp` here would
 * cause false negatives from clock skew and prematurely lock the user out
 * of their UI while their token is still server-side valid.
 */
export function decodeToken(token) {
  if (!token || typeof token !== "string") return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    // JWT uses base64url encoding — normalize before decoding
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Optional helper — available if a caller genuinely needs to know the
 * client-side view of expiry (e.g. proactively showing a "session about
 * to expire" banner). Not used for access-control gating.
 */
export function isTokenExpired(payload) {
  if (!payload?.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

/**
 * Extract role from a decoded JWT payload. Different backends use different
 * claim shapes — check several common paths and normalize to uppercase.
 */
export function getRoleFromPayload(payload) {
  if (!payload) return null;

  const raw =
    payload.role ??
    payload.userRole ??
    payload.user?.role ??
    payload.data?.role ??
    (Array.isArray(payload.roles) ? payload.roles[0] : payload.roles) ??
    (Array.isArray(payload.authorities) ? payload.authorities[0] : null) ??
    null;

  if (!raw) return null;
  // Normalize so backends sending "admin" match our "ADMIN" check
  return String(raw).toUpperCase().replace(/^ROLE_/, "");
}
