import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getAllDailyReports } from "../services/dailyReport";

export default function useAllDailyReports({ userId, status, from, to } = {}) {
  return useQuery({
    queryKey: ["daily-reports", "all", { userId, status, from, to }],
    queryFn: () => getAllDailyReports({ userId, status, from, to }),
    placeholderData: keepPreviousData,
  });
}
