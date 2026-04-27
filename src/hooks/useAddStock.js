import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addStock } from "../services/inventory";

/**
 * Add-stock mutation. Call as:
 *   mutation.mutateAsync({ productId, quantity, remarks })
 *
 * Invalidates the partial `['products']` key — the list query owns the
 * authoritative `stock` value, so we let it refetch rather than guessing
 * the new total client-side. Cheap, and avoids drift if the backend
 * applies any reorder-level / threshold logic on its end.
 */
export default function useAddStock({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addStock,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
