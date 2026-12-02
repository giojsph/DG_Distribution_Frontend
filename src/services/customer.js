import api from "../lib/api";

/**
 * Fetch customers. The `status` param is forwarded as-is — backend
 * accepts "active" | "deleted" | "all". Defaults to "active" so the page
 * lands on live records. `territory` narrows to one territory/area.
 *
 * Auth header is attached by the lib/api.js interceptor.
 */
export async function getCustomers({ status = "active", territory } = {}) {
  const params = status ? { status } : {};
  if (territory) params.territory = territory;
  const { data } = await api.get("/api/customer", { params });
  return data;
}

/**
 * Distinct territories with their active store counts, for the
 * territory pickers: `{ data: [{ territory, store_count }] }`. Admin-only.
 */
export async function getTerritories() {
  const { data } = await api.get("/api/customer/territories");
  return data;
}

/**
 * Address is sent as four structured parts; the backend joins them into
 * the legacy `address` string itself. When all four are omitted on an
 * update the existing address is left untouched (legacy customers that
 * only have a free-text address). `territory: null` clears it.
 */
function addressPayload({ street, barangay, cityMunicipality, province, territory }) {
  const payload = {};
  if (street !== undefined) payload.street = street;
  if (barangay !== undefined) payload.barangay = barangay;
  if (cityMunicipality !== undefined) payload.city_municipality = cityMunicipality;
  if (province !== undefined) payload.province = province;
  if (territory !== undefined) payload.territory = territory;
  return payload;
}

export async function createCustomer({
  storeName,
  ownerName,
  contactNumber,
  street,
  barangay,
  cityMunicipality,
  province,
  territory,
}) {
  const { data } = await api.post("/api/customer", {
    store_name: storeName,
    owner_name: ownerName,
    contact_number: contactNumber,
    ...addressPayload({ street, barangay, cityMunicipality, province, territory }),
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
  street,
  barangay,
  cityMunicipality,
  province,
  territory,
}) {
  const { data } = await api.patch(`/api/customer/${id}`, {
    store_name: storeName,
    owner_name: ownerName,
    contact_number: contactNumber,
    ...addressPayload({ street, barangay, cityMunicipality, province, territory }),
  });
  return data;
}

export async function deleteCustomer(id) {
  const { data } = await api.delete(`/api/customer/${id}`);
  return data;
}
