import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewDailyReport } from "../services/dailyReport";

export default function useReviewDailyReport({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reviewDailyReport,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["daily-reports"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
