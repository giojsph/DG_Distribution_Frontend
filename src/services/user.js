import api from "../lib/api";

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
