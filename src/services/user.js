import api from "../lib/api";

/**
 * Fetch the logged-in user's own profile (name/email/role). The JWT payload
 * only carries { user_id, role, isActivate } — no name or email — so this
 * is the only way the frontend can know the current user's actual name.
 */
export async function getMe() {
  const { data } = await api.get("/api/users/me");
  return data?.data ?? data;
}

/**
 * Fetch a paginated list of users.
 * Returns the full response payload (data + meta) so hooks can drive pagination.
 */
export async function getUsers({ page = 1, limit = 10 } = {}) {
  const { data } = await api.get("/api/users/", {
    params: { page, limit },
  });
  return data;
}

/**
 * Create a new user account. Requires an ADMIN token (enforced server-side;
 * frontend guards the UI so non-admins never reach this call).
 */
export async function createUser({ name, email, password, role }) {
  const { data } = await api.post("/api/users/create", {
    name,
    email,
    password,
    role,
  });
  return data;
}

/**
 * Update a user's name/email. The backend now also accepts a `role` field
 * on this same PATCH (it wires through to User.changeRole()) but nothing
 * calls this with a role change yet — EditUserModal only edits name/email.
 *
 * The email-conflict-on-self-edit bug and the isActive:true list filter
 * (both previously noted here) are fixed server-side as of the latest
 * backend pull — GET /api/users/ now takes a status=active|inactive|all
 * param (defaulting to "all"), so deactivated users show up again.
 */
export async function updateUser({ id, name, email }) {
  const { data } = await api.patch(`/api/users/${id}`, { name, email });
  return data;
}

/**
 * Activate/deactivate a user account. Two dedicated endpoints rather than
 * a single toggle — the backend rejects re-activating an already-active
 * user (and vice versa) with a 400, so the caller should only offer the
 * action that applies to the user's current state.
 */
export async function activateUser(id) {
  const { data } = await api.patch(`/api/users/${id}/activate`);
  return data;
}

export async function deactivateUser(id) {
  const { data } = await api.patch(`/api/users/${id}/deactivate`);
  return data;
}
