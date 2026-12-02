import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCategory } from "../services/category";

/**
 * Rename-category mutation. Call as `mutateAsync({ id, name })`.
 *
 * Products carry a denormalized `category_name`, so a rename has to
 * refresh the product lists as well as the categories list.
 */
export default function useUpdateCategory({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCategory,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
