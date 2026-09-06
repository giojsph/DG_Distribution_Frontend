import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitDailyReport } from "../services/dailyReport";

export default function useSubmitDailyReport({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitDailyReport,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["daily-reports"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
