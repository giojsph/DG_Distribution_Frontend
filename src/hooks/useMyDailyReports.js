import { useQuery } from "@tanstack/react-query";
import { getMyDailyReports } from "../services/dailyReport";

export default function useMyDailyReports() {
  return useQuery({
    queryKey: ["daily-reports", "mine"],
    queryFn: getMyDailyReports,
  });
}
