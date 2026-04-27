import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateBrand } from "../services/brand";

/**
 * Update-brand mutation. Call as:
 *   mutation.mutateAsync({ id, name })
 *
 * On success we write the server's returned brand straight into the
 * `['brands']` cache via setQueryData, rather than invalidating and
 * waiting for a refetch. Two reasons:
 *
 *   1. The PATCH response already contains the fully updated row
 *      (including fresh updatedAt), so a follow-up GET would just return
 *      the same data — one wasted round-trip.
 *   2. setQueryData is synchronous — the table re-renders with the new
 *      name before the mutation's `await` even resolves. No flicker,
 *      no reload, no "updating..." interlude.
 */
export default function useUpdateBrand({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }) => updateBrand(id, name),
    onSuccess: (data, variables, context) => {
      const updated = data?.result;
      if (updated?.id) {
        queryClient.setQueryData(["brands"], (prev) =>
          replaceBrandInPayload(prev, updated)
        );
      } else {
        // Safety net: if the response shape is unexpected, fall back to
        // refetch so we don't leave the UI showing stale data.
        queryClient.invalidateQueries({ queryKey: ["brands"] });
      }
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}

/**
 * Replace a single brand row inside whichever wrapper the cache happens
 * to hold (`{ result: [...] }`, array-at-root, or `{ data: [...] }`).
 * Preserving the wrapper keeps the useBrands selector happy on the next
 * read.
 */
function replaceBrandInPayload(payload, updated) {
  if (!payload) return payload;
  const swap = (arr) =>
    arr.map((b) => (b.id === updated.id ? { ...b, ...updated } : b));
  if (Array.isArray(payload)) return swap(payload);
  if (Array.isArray(payload.result))
    return { ...payload, result: swap(payload.result) };
  if (Array.isArray(payload.data))
    return { ...payload, data: swap(payload.data) };
  return payload;
}
