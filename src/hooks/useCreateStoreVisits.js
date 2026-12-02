import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createStoreVisits } from "../services/storeVisit";

/**
 * Assign routes. Accepts `{ userId, visits }` (by store) or
 * `{ userId, territory, visitDate }` (whole territory) — see the service.
 */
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
