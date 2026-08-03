import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPromo } from "../services/promo";

export default function useCreatePromo({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPromo,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
