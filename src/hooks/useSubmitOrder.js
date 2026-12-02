import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitOrder } from "../services/order";

/**
 * Submit the final customer order for a visit. Invalidates the visit
 * lists (their `order_id` flag flips), the per-visit order/count caches
 * and the admin orders list.
 */
export default function useSubmitOrder({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitOrder,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      queryClient.invalidateQueries({ queryKey: ["order", variables.storeVisitId] });
      queryClient.invalidateQueries({ queryKey: ["visit-count", variables.storeVisitId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
