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
 * Admin-only. Find the active product whose inventory has this exact
 * case code OR barcode (pass exactly one). 404s when nothing matches.
 * Returns `{ data: { product_id, quantity, case_code, barcode, product } }`.
 */
export async function lookupInventory({ caseCode, barcode }) {
  const { data } = await api.get("/api/inventory/lookup", {
    params: caseCode ? { case_code: caseCode } : { barcode },
  });
  return data;
}

/**
 * Admin-only. Set a product's case code and/or barcode. Each is unique
 * across products; pass `null` to clear one, omit (undefined) to leave
 * it as-is.
 */
export async function updateInventoryIdentifiers({ productId, caseCode, barcode }) {
  const body = {};
  if (caseCode !== undefined) body.case_code = caseCode;
  if (barcode !== undefined) body.barcode = barcode;
  const { data } = await api.patch(`/api/inventory/${productId}/identifiers`, body);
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

/**
 * Admin-only. Move stock between the good (sellable) and bad (damaged)
 * buckets. `action` is MARK_BAD (good -> bad), RESTORE (bad -> good) or
 * WRITE_OFF (discard bad stock). Quantity is a positive whole number and
 * can't exceed the bucket it's taken from.
 */
export async function adjustBadStock({ productId, action, quantity }) {
  const { data } = await api.patch(`/api/inventory/${productId}/stock/bad`, { action, quantity });
  return data;
}
