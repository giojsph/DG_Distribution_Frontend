import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateOrderStatus } from "../services/order";

/**
 * Advance an order's status (admin). Invalidates the admin orders list and
 * every per-visit order cache so the agent's "View order" shows the new status.
 */
export default function useUpdateOrderStatus({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateOrderStatus,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["performance"] });
      queryClient.invalidateQueries({ queryKey: ["quota"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
