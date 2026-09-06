import api from "../lib/api";

/**
 * Add stock to a product. Body matches the spec exactly: `{ quantity }`.
 * Auth header is attached by the lib/api.js interceptor.
 */
export async function addStock({ productId, quantity }) {
  const { data } = await api.patch(
    `/api/inventory/${productId}/stock/add`,
    { quantity }
  );
  return data;
}

/**
 * Deduct stock from a product. The deduct endpoint path wasn't specified
 * yet — best guess is the symmetric `/stock/deduct`. If the backend uses
 * a different verb (`/remove`, `/out`, etc.) just change the suffix
 * here; the call site doesn't care.
 */
export async function deductStock({ productId, quantity }) {
  const { data } = await api.patch(
    `/api/inventory/${productId}/stock/deduct`,
    { quantity }
  );
  return data;
}

/**
 * Set (not adjust) a product's low-stock threshold. Backend rejects this
 * for a soft-deleted product and 404s if the product has no Inventory row
 * yet (shouldn't happen — one is created alongside the product).
 */
export async function updateReorderLevel({ productId, reorderLevel }) {
  const { data } = await api.patch(
    `/api/inventory/${productId}/reorder-level`,
    { reorder_level: reorderLevel }
  );
  return data;
}
