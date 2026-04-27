import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteBrand } from "../services/brand";

/**
 * Delete-brand mutation. Same shape as useCreateBrand — caller passes a
 * brand id to `mutateAsync` and we invalidate `['brands']` on success so
 * the list refetches. Extra onSuccess/onError callbacks run after the
 * invalidation is queued.
 */
export default function useDeleteBrand({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBrand,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
