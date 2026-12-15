import api from "../lib/api";

/**
 * Admin-only. Paginated customer orders, newest first. `from`/`to` are
 * YYYY-MM-DD calendar days (inclusive) — the backend rejects any other
 * shape. Returns `{ data, meta }`; each order carries its store visit's
 * agent + customer, line items (suggested vs actual quantity, unit price)
 * and a computed `total_amount`. `status` filters by OPEN | IN_TRANSIT | DELIVERED.
 */
export async function getOrders({ from, to, customerId, userId, status, page = 1, limit = 25 } = {}) {
  const { data } = await api.get("/api/orders", {
    params: {
      from: from || undefined,
      to: to || undefined,
      customer_id: customerId || undefined,
      user_id: userId || undefined,
      status: status || undefined,
      page,
      limit,
    },
  });
  return data;
}

/**
 * The customer order for one store visit, or `null` when none has been
 * submitted yet (the backend 404s in that case — that's an expected state
 * for the agent's order screen, not an error).
 */
export async function getOrderByVisit(storeVisitId) {
  try {
    const { data } = await api.get(`/api/orders/store-visit/${storeVisitId}`);
    return data?.data ?? null;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}

/**
 * Agent-only. Submit the FINAL customer order for a visit. `items` is
 * `[{ product_id, quantity }]` with positive quantities, one row per
 * product. `priceType` is PRICE_1 (regular, default) or PRICE_2 (wholesale);
 * the chosen price is copied onto each order line. Requires a check-in and a submitted store inventory count
 * first, and is immutable afterwards — resubmitting identical items is a
 * no-op, anything different is a 409.
 */
export async function submitOrder({ storeVisitId, items, priceType }) {
  const { data } = await api.put(`/api/orders/store-visit/${storeVisitId}`, {
    items,
    price_type: priceType || undefined,
  });
  return data;
}

/**
 * Admin-only. Advance an order's status. It only moves forward one step at
 * a time: OPEN -> IN_TRANSIT -> DELIVERED (anything else is a 409).
 */
export async function updateOrderStatus({ orderId, status }) {
  const { data } = await api.patch(`/api/orders/${orderId}/status`, { status });
  return data;
}
