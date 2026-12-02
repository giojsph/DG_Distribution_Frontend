import api from "../lib/api";

/**
 * Current stock levels at one store (customer). Used to know what's
 * actually sellable there before recording a SALE transaction.
 *
 * Note: this endpoint wraps its payload as `{ result }`, not `{ data }`
 * like the rest of the API — confirmed against
 * store-inventory.controller.ts, not a client-side typo.
 */
export async function getStoreInventory(customerId) {
  const { data } = await api.get(`/api/store-inventory/${customerId}`);
  return data;
}

/**
 * Direct IN/OUT correction of a store's stock — outside a formal
 * transaction (breakage, spoilage, recount, etc). `storeVisitId` is
 * required when the caller is an agent (the backend rejects it
 * otherwise) and must be one of their own visits at that store; admins
 * can omit it.
 */
export async function adjustStoreStock({ customerId, productId, quantity, type, storeVisitId }) {
  const { data } = await api.patch(`/api/store-inventory/${customerId}/${productId}/stock`, {
    quantity,
    type,
    store_visit_id: storeVisitId,
  });
  return data;
}

/**
 * Admin view (no `storeVisitId`): top products by past sales at this
 * store. With a `storeVisitId`: the order suggestions computed from that
 * visit's inventory count (409 until a count has been submitted). Agents
 * must always pass their visit id. Wrapped as `{ result }`, same as
 * getStoreInventory above.
 */
export async function getStoreRecommendations(customerId, storeVisitId) {
  const { data } = await api.get(`/api/store-inventory/${customerId}/recommendation`, {
    params: storeVisitId ? { store_visit_id: storeVisitId } : undefined,
  });
  return data;
}

/**
 * The physical stock count an agent submitted during one visit, with the
 * server-computed suggestion for each product:
 *   suggested_quantity = max(0, recent_units_out − counted quantity)
 * where `recent_units_out` is the store's last-30-day demand. Returns
 * `{ result: [{ product_id, product_name, quantity, recent_units_out,
 * suggested_quantity, active }] }` — an empty list until a count exists.
 */
export async function getVisitCount({ customerId, storeVisitId }) {
  const { data } = await api.get(`/api/store-inventory/${customerId}/visit-count`, {
    params: { store_visit_id: storeVisitId },
  });
  return data;
}

/**
 * Agent-only. Submit (or replace) the store inventory count for a visit.
 * `items` is `[{ product_id, quantity }]` — zero is a valid count, each
 * product once. Requires a check-in; rejected once the visit's order is
 * final.
 */
export async function submitVisitCount({ customerId, storeVisitId, items }) {
  const { data } = await api.put(`/api/store-inventory/${customerId}/visit-count`, {
    store_visit_id: storeVisitId,
    items,
  });
  return data;
}
