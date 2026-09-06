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
 * Top products by past sales at this store — a lightweight nudge for
 * what to stock/sell there, not a hard rule. Wrapped as `{ result }`,
 * same as getStoreInventory above.
 */
export async function getStoreRecommendations(customerId) {
  const { data } = await api.get(`/api/store-inventory/${customerId}/recommendation`);
  return data;
}
