import api from "../lib/api";

export async function getPromos() {
  const { data } = await api.get("/api/promo");
  return data;
}

/**
 * Create a promo code. `discountType` is one of:
 *   - "PERCENTAGE"     → discountValue is a 0–100 percent
 *   - "FIXED_AMOUNT"   → discountValue is a money amount
 *
 * `expiresAt` should be an ISO-8601 string. Auth is attached by the
 * lib/api.js request interceptor.
 */
export async function createPromo({
  code,
  discountType,
  discountValue,
  maxUsage,
  expiresAt,
}) {
  const { data } = await api.post("/api/promo", {
    code,
    discountType,
    discountValue,
    maxUsage,
    expiresAt,
  });
  return data;
}

export async function disablePromo(id) {
  const { data } = await api.patch(`/api/promo/${id}/disabled`);
  return data;
}

export async function enablePromo(id) {
  const { data } = await api.patch(`/api/promo/${id}/enabled`);
  return data;
}
