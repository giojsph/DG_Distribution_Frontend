import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteStoreVisit } from "../services/storeVisit";

export default function useDeleteStoreVisit({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteStoreVisit,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
