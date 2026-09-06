import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adjustStoreStock } from "../services/storeInventory";

export default function useAdjustStoreStock({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adjustStoreStock,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-inventory"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
