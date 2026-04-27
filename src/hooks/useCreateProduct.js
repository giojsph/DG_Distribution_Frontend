import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createProduct } from "../services/product";

/**
 * Create-product mutation. Call as:
 *   mutation.mutateAsync({ modelId, productName, price, category })
 *
 * Invalidates the partial `['products']` key so every page/category
 * variant refetches — the new row may belong on a different page than
 * the one currently showing, but invalidating all variants keeps the
 * cache honest without us having to reason about insertion order.
 */
export default function useCreateProduct({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProduct,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
