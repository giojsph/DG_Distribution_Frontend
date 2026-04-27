import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBrand } from "../services/brand";

/**
 * Create-brand mutation. Mirrors the shape of useCreateUser so the rest of
 * the app has one mutation-hook pattern. Invalidates `['brands']` on
 * success so a future useBrands() list hook auto-refetches without needing
 * to touch this file.
 */
export default function useCreateBrand({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBrand,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
