import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setPerformanceTarget } from "../services/performance";

export default function useSetPerformanceTarget({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setPerformanceTarget,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["performance"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
