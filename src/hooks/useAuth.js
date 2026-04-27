import { useCallback, useEffect, useState } from "react";
import { getCurrentUser, hasRole, logout } from "../services/auth";

/**
 * Reactive auth hook. Re-reads the decoded JWT from localStorage when:
 *  - the component mounts
 *  - localStorage changes in another tab (storage event)
 *  - the window/tab regains focus
 *  - the tab becomes visible again
 *
 * This prevents stale state when the user switches tabs or logs in elsewhere.
 */
export default function useAuth() {
  const [user, setUser] = useState(() => getCurrentUser());

  const refresh = useCallback(() => {
    setUser(getCurrentUser());
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      // Only refresh if the auth key (or all keys via clear) changed
      if (!e.key || e.key === "auth_token") refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  return {
    user,
    role: user?.role || null,
    isAuthenticated: !!user,
    isAdmin: hasRole("ADMIN"),
    hasRole,
    refresh,
    logout,
  };
}
