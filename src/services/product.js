import api from "../lib/api";

/**
 * Paginated product list. The backend returns a flat `meta` block with
 * page/limit/total/totalPage — we forward whatever it sends and let the
 * page component normalize.
 *
 * `category` is optional; pass an empty string (or omit) to skip the
 * filter — that's how the API spec defines it.
 */
export async function getProducts({ page = 1, limit = 10, category = "" } = {}) {
  const { data } = await api.get("/api/product/", {
    params: { page, limit, category },
  });
  return data;
}

/**
 * Create a product. Auth header is attached by the lib/api.js
 * interceptor — no need to pass it here.
 */
export async function createProduct({ modelId, productName, price, category }) {
  const { data } = await api.post("/api/product", {
    model_id: modelId,
    product_name: productName,
    price,
    category,
  });
  return data;
}

/**
 * Update an existing product. Always sends the full editable payload —
 * keeps the call site simple and the request idempotent.
 */
export async function updateProduct({ id, modelId, productName, price, category }) {
  const { data } = await api.patch(`/api/product/${id}`, {
    model_id: modelId,
    product_name: productName,
    price,
    category,
  });
  return data;
}

export async function deleteProduct(id) {
  const { data } = await api.delete(`/api/product/${id}`);
  return data;
}
