import api from "../lib/api";

/**
 * Record a sale or delivery against a store visit. Agent-only, and only
 * for a visit assigned to them.
 *
 *   type: "SALE"     — deducts STORE stock (the store sold to a customer)
 *   type: "DELIVERY" — deducts WAREHOUSE stock, adds STORE stock
 *
 * `promoCode` is only meaningful for SALE — the backend rejects it on a
 * DELIVERY. Omit it (don't send an empty string) when there's no code.
 */
export async function createTransaction({ storeVisitId, type, items, promoCode }) {
  const { data } = await api.post("/api/transaction/", {
    store_visit_id: storeVisitId,
    type,
    items,
    promo_code: promoCode || undefined,
  });
  return data;
}

export async function getTransactionsByStoreVisit(storeVisitId) {
  const { data } = await api.get(`/api/transaction/store-visit/${storeVisitId}`);
  return data;
}
