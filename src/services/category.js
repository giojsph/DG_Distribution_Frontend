import api from "../lib/api";

/**
 * Product categories. Any authenticated role can read the list; creating
 * and renaming are ADMIN-only. There is no delete endpoint — products
 * reference a category by id, so categories can be renamed but not removed.
 * Responses are wrapped as `{ data }` ({ data: [{ id, name }] } for the list).
 */
export async function getCategories() {
  const { data } = await api.get("/api/category");
  return data;
}

export async function createCategory(name) {
  const { data } = await api.post("/api/category", { name });
  return data;
}

export async function updateCategory({ id, name }) {
  const { data } = await api.patch(`/api/category/${id}`, { name });
  return data;
}
