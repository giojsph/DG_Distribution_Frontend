import api from "../lib/api";

/**
 * Fetch all models. The endpoint joins brand_name in the response, so
 * callers don't need to look it up against the brands list separately.
 *
 * `includeDeleted` defaults to false to match the table's expectation of
 * showing only live rows.
 */
export async function getModels({ includeDeleted = false } = {}) {
  const { data } = await api.get("/api/model", {
    params: { includeDeleted },
  });
  return data;
}

/**
 * Create a new model under a brand. Auth is attached by the lib/api.js
 * request interceptor — no need to set Authorization here.
 */
export async function createModel({ brandId, modelName }) {
  const { data } = await api.post("/api/model", {
    brand_id: brandId,
    model_name: modelName,
  });
  return data;
}

/**
 * Update an existing model. Backend accepts both fields, so we always
 * send the pair — even if only one changed — to keep the call site
 * simple and the request idempotent.
 */
export async function updateModel({ id, brandId, modelName }) {
  const { data } = await api.patch(`/api/model/${id}`, {
    brand_id: brandId,
    model_name: modelName,
  });
  return data;
}

/**
 * Soft/hard delete handled server-side; we just fire the id.
 */
export async function deleteModel(id) {
  const { data } = await api.delete(`/api/model/${id}`);
  return data;
}
