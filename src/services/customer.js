import api from "../lib/api";

/**
 * Fetch customers. The `status` param is forwarded as-is — backend
 * currently accepts "active" (and presumably "inactive" / omitted for
 * all). Defaults to "active" so the page lands on live records.
 *
 * Auth header is attached by the lib/api.js interceptor.
 */
export async function getCustomers({ status = "active" } = {}) {
  const { data } = await api.get("/api/customer", {
    params: status ? { status } : {},
  });
  return data;
}

export async function createCustomer({
  storeName,
  ownerName,
  contactNumber,
  address,
}) {
  const { data } = await api.post("/api/customer", {
    store_name: storeName,
    owner_name: ownerName,
    contact_number: contactNumber,
    address,
  });
  return data;
}

/**
 * Update an existing customer. Always sends the full editable payload —
 * keeps the call site simple and the request idempotent.
 */
export async function updateCustomer({
  id,
  storeName,
  ownerName,
  contactNumber,
  address,
}) {
  const { data } = await api.patch(`/api/customer/${id}`, {
    store_name: storeName,
    owner_name: ownerName,
    contact_number: contactNumber,
    address,
  });
  return data;
}

export async function deleteCustomer(id) {
  const { data } = await api.delete(`/api/customer/${id}`);
  return data;
}
