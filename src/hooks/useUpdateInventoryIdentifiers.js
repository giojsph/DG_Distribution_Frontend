import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateInventoryIdentifiers } from "../services/inventory";

/**
 * Set a product's case code / barcode. The products list embeds both, so
 * refetch it on success.
 */
export default function useUpdateInventoryIdentifiers({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateInventoryIdentifiers,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
