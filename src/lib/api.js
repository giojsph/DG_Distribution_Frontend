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
 */
api.interceptors.request.use((config) => {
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
  // No localStorage check here; we can't read HttpOnly cookies from JS
  // anyway, so the only way to know if refresh works is to try.
  refreshInFlight = api
    .post("/api/auth/refresh", null, { _skipAuthRefresh: true })
    .then((res) => {
      const next =
        res.data?.accessToken ?? res.data?.access_token ?? res.data?.token;
      if (!next) throw new Error("Refresh response missing accessToken");
      localStorage.setItem(TOKEN_KEY, next);
      return next;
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
