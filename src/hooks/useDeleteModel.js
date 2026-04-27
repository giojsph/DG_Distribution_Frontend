import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteModel } from "../services/model";

/**
 * Delete-model mutation. Caller passes a model id to `mutateAsync`; we
 * invalidate the partial `['models']` key so every includeDeleted variant
 * refetches.
 */
export default function useDeleteModel({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteModel,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
