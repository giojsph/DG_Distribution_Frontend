import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deductStock } from "../services/inventory";

/**
 * Deduct-stock mutation. Mirror of useAddStock. Same invalidation
 * strategy — the list owns the truth, refetch after success.
 */
export default function useDeductStock({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deductStock,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
