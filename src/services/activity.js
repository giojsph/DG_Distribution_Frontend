import api from "../lib/api";

/**
 * Best-effort GPS capture for an agent's own visit. Called client-side
 * from the browser Geolocation API — failures (denied permission,
 * unsupported browser) should be caught by the caller and treated as
 * non-fatal; check-in/out don't depend on this succeeding.
 */
export async function recordLocation({ latitude, longitude, storeVisitId }) {
  const { data } = await api.post("/api/activity/location", {
    latitude,
    longitude,
    store_visit_id: storeVisitId,
  });
  return data;
}

/** Admin-only. Raw GPS log, optionally filtered to one agent/date range. */
export async function getAgentLocations({ userId, from, to } = {}) {
  const { data } = await api.get("/api/activity/locations", {
    params: { user_id: userId, from, to },
  });
  return data;
}

/**
 * Admin-only. Per-visit rollup of an agent's day: transactions, delivery
 * evidence, and captured locations, nested under each store visit.
 */
export async function getAgentActivities({ userId, visitDate } = {}) {
  const { data } = await api.get("/api/activity/agents", {
    params: { user_id: userId, visit_date: visitDate },
  });
  return data;
}
