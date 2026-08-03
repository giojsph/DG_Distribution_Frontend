import { useMutation, useQueryClient } from "@tanstack/react-query";
import { enablePromo, disablePromo } from "../services/promo";

/**
 * Toggle a promo's active state. Call as:
 *   mutation.mutateAsync({ id, enable: true | false })
 *
 * Optimistic update: we flip `isActive` in the cache immediately so the
 * status badge and action button update without waiting for the server.
 * If the request fails, the previous cache is restored. On success we
 * also invalidate so any server-side derived flags re-sync (e.g. if
 * disabling clears something else).
 */
export default function useTogglePromo({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, enable }) => (enable ? enablePromo(id) : disablePromo(id)),
    onMutate: async ({ id, enable }) => {
      await queryClient.cancelQueries({ queryKey: ["promos"] });
      const previous = queryClient.getQueryData(["promos"]);
      queryClient.setQueryData(["promos"], (prev) =>
        flipActiveInPayload(prev, id, enable)
      );
      return { previous };
    },
    onError: (err, variables, context) => {
      // Roll back the optimistic write.
      if (context?.previous) {
        queryClient.setQueryData(["promos"], context.previous);
      }
      onError?.(err, variables, context);
    },
    onSuccess: (data, variables, context) => {
      onSuccess?.(data, variables, context);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
    },
  });
}

function flipActiveInPayload(payload, id, isActive) {
  if (!payload) return payload;
  const swap = (arr) =>
    arr.map((p) => (p.id === id ? { ...p, isActive } : p));
  if (Array.isArray(payload)) return swap(payload);
  if (Array.isArray(payload.data))
    return { ...payload, data: swap(payload.data) };
  if (Array.isArray(payload.result))
    return { ...payload, result: swap(payload.result) };
  return payload;
}
