import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitVisitCount } from "../services/storeInventory";

/**
 * Submit/replace a visit's store inventory count. The response IS the
 * fresh count (with suggestions), so it's written straight into the
 * cache — the order step renders without a refetch round-trip.
 */
export default function useSubmitVisitCount({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitVisitCount,
    onSuccess: (data, variables, context) => {
      queryClient.setQueryData(["visit-count", variables.storeVisitId], data);
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      queryClient.invalidateQueries({ queryKey: ["store-inventory", variables.customerId] });
      queryClient.invalidateQueries({ queryKey: ["store-recommendations", variables.customerId] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
