import { useQuery } from "@tanstack/react-query";
import { getStoreRecommendations } from "../services/storeInventory";

/**
 * Admin: top sellers for a store (omit `storeVisitId`). Pass a
 * `storeVisitId` for the suggestions derived from that visit's count.
 */
export default function useStoreRecommendations(customerId, storeVisitId) {
  return useQuery({
    queryKey: ["store-recommendations", customerId, storeVisitId ?? null],
    queryFn: () => getStoreRecommendations(customerId, storeVisitId),
    enabled: Boolean(customerId),
  });
}
