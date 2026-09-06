import api from "../lib/api";

/**
 * Fetch all assigned routes / store visits. Backend returns a flat list
 * under `data` with denormalized customer fields (store_name, owner_name)
 * — no need for a join on the client.
 */
export async function getStoreVisits() {
  const { data } = await api.get("/api/store-visit/");
  return data;
}

/**
 * Assign one or more visits to an agent. Body shape per the spec:
 *   {
 *     user_id: "<agent-id>",
 *     visits: [{ customer_id, visit_date }, ...]
 *   }
 *
 * `visit_date` is sent as ISO-8601. The backend stores it as a date
 * (no time component implied), so we send midnight UTC.
 */
export async function createStoreVisits({ userId, visits }) {
  const { data } = await api.post("/api/store-visit", {
    user_id: userId,
    visits,
  });
  return data;
}

/**
 * Fetch one agent's assigned routes, optionally filtered to a single
 * visit date (midnight-UTC ISO string, matched exactly by the backend).
 * A USER-role caller may only pass their own id — the backend 403s
 * otherwise; ADMIN can pass anyone's.
 */
export async function getAssignedRoutes(userId, { visitDate } = {}) {
  const { data } = await api.get(`/api/store-visit/${userId}`, {
    params: visitDate ? { visit_date: visitDate } : undefined,
  });
  return data;
}

/**
 * Mark arrival/departure for a store visit. Agent-only, and only for a
 * visit assigned to them — the backend rejects marking time-out before
 * time-in, or marking either twice.
 */
export async function markTimeIn(id) {
  const { data } = await api.patch(`/api/store-visit/${id}/time-in`);
  return data;
}

export async function markTimeOut(id) {
  const { data } = await api.patch(`/api/store-visit/${id}/time-out`);
  return data;
}

/**
 * Move an assigned-but-not-yet-started visit to a different agent,
 * customer, and/or date. Admin-only. The backend rejects this once the
 * visit has a time_in/time_out (it's "in progress" at that point) and
 * requires the target agent to be an active USER-role account.
 */
export async function reassignRoute({ id, userId, customerId, visitDate }) {
  const { data } = await api.patch(`/api/store-visit/${id}/reassign`, {
    user_id: userId,
    customer_id: customerId,
    visit_date: visitDate,
  });
  return data;
}

/**
 * Cancel an assigned route outright. Admin-only. Same "not started yet"
 * restriction as reassign — the entity refuses to delete a visit that
 * already has a time_in or time_out.
 */
export async function deleteStoreVisit(id) {
  const { data } = await api.delete(`/api/store-visit/${id}`);
  return data;
}
