import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adjustBadStock } from "../services/inventory";

/** Good <-> bad stock mutation. The products list owns stock, so refetch it. */
export default function useAdjustBadStock({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adjustBadStock,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
