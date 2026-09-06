import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateReorderLevel } from "../services/inventory";

export default function useUpdateReorderLevel({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateReorderLevel,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
