import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCustomer } from "../services/customer";

/**
 * Create-customer mutation. Invalidates the partial `['customers']` key
 * so every status variant refetches.
 */
export default function useCreateCustomer({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCustomer,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      // A new store can introduce a new territory (or change its count).
      queryClient.invalidateQueries({ queryKey: ["territories"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
