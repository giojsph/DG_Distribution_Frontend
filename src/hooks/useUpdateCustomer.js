import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCustomer } from "../services/customer";

/**
 * Update-customer mutation. Call as:
 *   mutation.mutateAsync({ id, storeName, ownerName, contactNumber, street, barangay,
 *                         cityMunicipality, province, territory })
 *
 * Same setQueryData-first pattern as useUpdateBrand: the PATCH response
 * carries the fully-updated row, so we write it directly into every
 * cached `['customers', { status: ... }]` variant rather than waiting on
 * a refetch. Synchronous re-render, no flicker.
 *
 * Falls back to invalidate if the response shape isn't what we expect.
 */
export default function useUpdateCustomer({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCustomer,
    onSuccess: (data, variables, context) => {
      const updated = data?.data;
      if (updated?.id) {
        // Patch every cached status variant — active/inactive/all may
        // each hold their own copy of the row.
        const caches = queryClient.getQueriesData({ queryKey: ["customers"] });
        for (const [key] of caches) {
          queryClient.setQueryData(key, (prev) =>
            replaceCustomerInPayload(prev, updated)
          );
        }
      } else {
        queryClient.invalidateQueries({ queryKey: ["customers"] });
      }
      // Territory edits change the distinct-territory list and counts.
      queryClient.invalidateQueries({ queryKey: ["territories"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}

function replaceCustomerInPayload(payload, updated) {
  if (!payload) return payload;
  const swap = (arr) =>
    arr.map((c) => (c.id === updated.id ? { ...c, ...updated } : c));
  if (Array.isArray(payload)) return swap(payload);
  if (Array.isArray(payload.data))
    return { ...payload, data: swap(payload.data) };
  if (Array.isArray(payload.result))
    return { ...payload, result: swap(payload.result) };
  return payload;
}
