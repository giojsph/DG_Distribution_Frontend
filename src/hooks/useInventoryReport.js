import { useQuery } from "@tanstack/react-query";
import { getInventoryReport } from "../services/report";

export default function useInventoryReport({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["reports", "inventory"],
    queryFn: getInventoryReport,
    enabled,
  });
}
