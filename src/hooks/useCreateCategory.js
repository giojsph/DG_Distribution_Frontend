import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCategory } from "../services/category";

export default function useCreateCategory({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCategory,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
