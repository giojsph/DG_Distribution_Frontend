import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createModel } from "../services/model";

/**
 * Create-model mutation. Call as:
 *   mutation.mutateAsync({ brandId, modelName })
 *
 * Invalidates every `['models', ...]` cache entry — uses a partial query
 * key so it catches the includeDeleted variants too without us having to
 * enumerate them.
 */
export default function useCreateModel({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createModel,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
