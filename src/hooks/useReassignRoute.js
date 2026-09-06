import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reassignRoute } from "../services/storeVisit";

export default function useReassignRoute({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reassignRoute,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
