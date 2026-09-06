import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setQuota } from "../services/quota";

export default function useSetQuota({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setQuota,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["quota"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
