import { useMutation, useQueryClient } from "@tanstack/react-query";
import { restoreProduct } from "../services/product";

export default function useRestoreProduct({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: restoreProduct,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
