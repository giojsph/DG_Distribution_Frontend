import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProduct } from "../services/product";

export default function useDeleteProduct({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
