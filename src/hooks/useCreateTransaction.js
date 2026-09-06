import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTransaction } from "../services/transaction";

export default function useCreateTransaction({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTransaction,
    onSuccess: (data, variables, context) => {
      // A recorded transaction can change store/warehouse stock and (for
      // a SALE) a promo's usage count — invalidate everything it could
      // have touched rather than trying to patch the cache by hand.
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      queryClient.invalidateQueries({ queryKey: ["store-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
