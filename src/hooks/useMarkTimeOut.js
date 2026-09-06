import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markTimeOut } from "../services/storeVisit";

export default function useMarkTimeOut({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markTimeOut,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["store-visits"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
