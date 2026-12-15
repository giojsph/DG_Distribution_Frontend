import api from "../lib/api";

/**
 * Paginated product list. The backend returns a flat `meta` block with
 * page/limit/total/totalPage — we forward whatever it sends and let the
 * page component normalize.
 *
 * `category` is optional; pass an empty string (or omit) to skip the
 * filter — that's how the API spec defines it. `status` mirrors the same
 * "active" | "deleted" | "all" filter the users list uses — defaults to
 * "active" so every existing call site keeps seeing what it always has.
 */
export async function getProducts({ page = 1, limit = 10, category = "", status = "active" } = {}) {
  const { data } = await api.get("/api/product/", {
    params: { page, limit, category, status },
  });
  return data;
}

/**
 * Create a product. `price` is Price 1 (regular); `wholesalePrice` is the
 * optional Price 2. Auth header is attached by the lib/api.js
 * interceptor — no need to pass it here.
 */
export async function createProduct({ modelId, productName, price, wholesalePrice, category }) {
  const { data } = await api.post("/api/product", {
    model_id: modelId,
    product_name: productName,
    price,
    wholesale_price: wholesalePrice ?? undefined,
    category,
  });
  return data;
}

/**
 * Update an existing product. Always sends the full editable payload —
 * keeps the call site simple and the request idempotent.
 */
export async function updateProduct({ id, modelId, productName, price, wholesalePrice, category }) {
  const { data } = await api.patch(`/api/product/${id}`, {
    model_id: modelId,
    product_name: productName,
    price,
    // null clears Price 2; omitted leaves it as is.
    wholesale_price: wholesalePrice,
    category,
  });
  return data;
}

export async function deleteProduct(id) {
  const { data } = await api.delete(`/api/product/${id}`);
  return data;
}

/**
 * Undo a soft delete. Only meaningful for a product currently in the
 * "deleted" list — the backend 400s if it isn't actually deleted.
 */
export async function restoreProduct(id) {
  const { data } = await api.patch(`/api/product/${id}/restore`);
  return data;
}
