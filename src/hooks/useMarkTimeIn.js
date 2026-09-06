import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markTimeIn } from "../services/storeVisit";

export default function useMarkTimeIn({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markTimeIn,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
