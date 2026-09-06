import { useQuery } from "@tanstack/react-query";
import { getSalesReport } from "../services/report";

export default function useSalesReport({ from, to, userId, enabled = true } = {}) {
  return useQuery({
    queryKey: ["reports", "sales", { from, to, userId }],
    queryFn: () => getSalesReport({ from, to, userId }),
    enabled,
  });
}
