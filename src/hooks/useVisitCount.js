import { useQuery } from "@tanstack/react-query";
import { getVisitCount } from "../services/storeInventory";

/**
 * The store inventory count (+ computed order suggestions) for one visit.
 * Empty `result` means the agent hasn't counted yet.
 */
export default function useVisitCount({ customerId, storeVisitId } = {}) {
  return useQuery({
    queryKey: ["visit-count", storeVisitId],
    queryFn: () => getVisitCount({ customerId, storeVisitId }),
    enabled: Boolean(customerId && storeVisitId),
  });
}
