import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProduct } from "../services/product";

/**
 * Update-product mutation. Call as:
 *   mutation.mutateAsync({ id, modelId, productName, price, category })
 *
 * Unlike useUpdateBrand/useUpdateModel we *invalidate* rather than
 * setQueryData. Two reasons specific to products:
 *   1. The PATCH response carries `model_id` but not the joined
 *      `model_name` the table renders — we'd have to look it up from
 *      another query to reconstruct the row.
 *   2. The list is paginated + filterable by category. Patching just the
 *      visible page leaves stale rows on other cached pages, and a
 *      category change on edit means the row may belong on a different
 *      filtered view entirely.
 * One quick refetch keeps every variant honest.
 */
export default function useUpdateProduct({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProduct,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
