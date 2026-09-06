import { Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

/**
 * Route-level RBAC gate. Sits inside ProtectedRoute (so auth is already
 * guaranteed) and blocks access when the current user's role isn't in
 * `allowedRoles` — sent back to /dashboard, which renders its own
 * role-appropriate view instead of a dead end.
 */
export default function RoleRoute({ allowedRoles, children }) {
  const { role } = useAuth();

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
