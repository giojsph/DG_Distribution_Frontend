import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createStoreVisits } from "../services/storeVisit";

export default function useCreateStoreVisits({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStoreVisits,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
