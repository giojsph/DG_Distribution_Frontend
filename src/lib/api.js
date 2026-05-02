import axios from "axios";

// Two separate tokens. The backend signs them with different secrets:
//   - access token  (~15m) — kept in localStorage, sent as Bearer
//   - refresh token (~7d)  — set by the backend as an HTTP-only cookie
//                            on /api/auth/login. JS can't read it (good —
//                            it's protected from XSS), and the browser
//                            sends it automatically when withCredentials
//                            is on.
const TOKEN_KEY = "auth_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
  // Cookies flow on every request — required for the HTTP-only refresh
  // cookie to reach /api/auth/refresh, and for /api/auth/login's
  // Set-Cookie response to actually be stored.
  withCredentials: true,
});

/**
 * Attach the access token to every request. The refresh token rides
 * along automatically as an HTTP-only cookie, so we don't touch it
 * here — and we couldn't read it from JS even if we wanted to.
 *
 * Exception: the refresh call itself (`_skipAuthRefresh: true`) goes
 * out WITHOUT a Bearer header. If we sent the (likely expired) access
 * token, any backend middleware doing access-token verification on the
 * refresh route would 401 before the handler reads the refresh cookie —
 * a textbook way to lock yourself out at minute 15.
 */
api.interceptors.request.use((config) => {
  if (config._skipAuthRefresh) return config;
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Single-flight refresh state.
 *
 * If N requests fire and all 401 at the same time, we want exactly one
 * call to /api/auth/refresh — not N. Every interceptor invocation that
 * needs a refresh awaits the same in-flight promise; once it resolves,
 * each one retries its own original request with the new token.
 */
let refreshInFlight = null;

function performRefresh() {
  if (refreshInFlight) return refreshInFlight;

  // The refresh token is a cookie — the browser ships it for us as long
  // as withCredentials is on (configured on the axios instance above).
  refreshInFlight = api
    // Body MUST be `{}` (not `null` / `undefined`) — Express's body-parser
    // runs in strict mode by default, which rejects any top-level token
    // that isn't `[` or `{`. Sending `null` serializes to the literal
    // string "null" and crashes the parser before the route handler even
    // runs, surfacing as an opaque 500. The cookie auth still works; the
    // request just never gets to the handler that reads it.
    .post("/api/auth/refresh", {}, { _skipAuthRefresh: true })
    .then((res) => {
      const next =
        res.data?.accessToken ?? res.data?.access_token ?? res.data?.token;
      if (!next) throw new Error("Refresh response missing accessToken");
      localStorage.setItem(TOKEN_KEY, next);
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.info("[auth] Refresh succeeded — new access token stored.");
      }
      return next;
    })
    .catch((err) => {
      // Bubble up, but log the *why* first. This is the single most
      // useful breadcrumb for debugging "I keep getting logged out":
      // it tells us whether the backend rejected the refresh (and how),
      // or whether it never reached the backend at all (CORS / network).
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.error("[auth] Refresh failed.", {
          status: err?.response?.status,
          data: err?.response?.data,
          // Headers help spot CORS issues — if there's no
          // access-control-allow-credentials, the cookie wasn't sent.
          responseHeaders: err?.response?.headers,
          message: err?.message,
          // No-response means CORS preflight failure or network error.
          hasResponse: !!err?.response,
        });
      }
      throw err;
    })
    .finally(() => {
      // Clear once settled (success or failure) so the next 401 can try again.
      refreshInFlight = null;
    });

  return refreshInFlight;
}

/**
 * Response interceptor: on 401, try a one-shot refresh-and-retry. If the
 * refresh itself fails (or we've already retried this request once), wipe
 * the session and bounce to /login.
 *
 * Skipped entirely for requests flagged `_skipAuthRefresh` (the refresh
 * call itself, plus anything else that opts out) so we never recurse.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !original._skipAuthRefresh
    ) {
      original._retry = true;
      try {
        const newToken = await performRefresh();
        // Rewrite the header on the original request — the request
        // interceptor reads from localStorage so a retry would also pick
        // it up, but setting it explicitly avoids any race with a
        // concurrent logout writing over the storage slot.
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        // Refresh failed — session is genuinely dead. Fall through to
        // the hard-logout below.
      }
    }

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      // Avoid bouncing if we're already on /login (e.g. a failed login
      // attempt also returns 401 and shouldn't trigger a redirect loop).
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export { TOKEN_KEY };
export default api;
