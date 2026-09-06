import { useQuery } from "@tanstack/react-query";
import { getAgentPerformanceReport } from "../services/report";

export default function useAgentPerformanceReport({ from, to, userId, enabled = true } = {}) {
  return useQuery({
    queryKey: ["reports", "agents", { from, to, userId }],
    queryFn: () => getAgentPerformanceReport({ from, to, userId }),
    enabled,
  });
}
