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
