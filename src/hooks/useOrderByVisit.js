import { useQuery } from "@tanstack/react-query";
import { getOrderByVisit } from "../services/order";

/**
 * The order for one store visit — resolves to `null` (not an error) when
 * the agent hasn't submitted one yet.
 */
export default function useOrderByVisit(storeVisitId) {
  return useQuery({
    queryKey: ["order", storeVisitId],
    queryFn: () => getOrderByVisit(storeVisitId),
    enabled: Boolean(storeVisitId),
  });
}
