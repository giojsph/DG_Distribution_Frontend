import api from "../lib/api";

/**
 * Fetch all brands. Returns the full payload ({ result: [...] }) so the
 * caller can drive any future pagination/meta without changing this layer.
 */
export async function getBrands() {
  const { data } = await api.get("/api/brand/");
  return data;
}

/**
 * Create a new brand. The axios instance in lib/api.js attaches the Bearer
 * token via its request interceptor, so we don't set Authorization here —
 * doing so would just duplicate the header and tightly couple this service
 * to the auth storage implementation.
 *
 * Returns the full response payload so callers can read whichever shape the
 * backend uses (`result`, `brand`, `data`, etc.).
 */
export async function createBrand(brandName) {
  const { data } = await api.post("/api/brand/create", {
    brand_name: brandName,
  });
  return data;
}

/**
 * Update a brand's name. Partial update — only `brand_name` is in the
 * body — so PATCH matches REST semantics. Flip to `api.put` if the
 * backend requires it.
 */
export async function updateBrand(id, brandName) {
  const { data } = await api.patch(`/api/brand/${id}`, {
    brand_name: brandName,
  });
  return data;
}

/**
 * Delete a brand by id. Returns the full payload (typically just
 * `{ message }`) so callers can surface the server's confirmation text
 * if they want.
 */
export async function deleteBrand(id) {
  const { data } = await api.delete(`/api/brand/${id}`);
  return data;
}
