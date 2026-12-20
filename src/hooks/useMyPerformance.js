import { useQuery } from "@tanstack/react-query";
import { getMyPerformance } from "../services/performance";

/** Agent's brand × metric performance for one day (default: today). */
export default function useMyPerformance({ date } = {}) {
  return useQuery({
    queryKey: ["performance", "mine", date],
    queryFn: () => getMyPerformance({ date }),
    refetchOnWindowFocus: true,
  });
}
