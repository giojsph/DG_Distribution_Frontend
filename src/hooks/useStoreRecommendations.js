import { useQuery } from "@tanstack/react-query";
import { getStoreRecommendations } from "../services/storeInventory";

export default function useStoreRecommendations(customerId) {
  return useQuery({
    queryKey: ["store-recommendations", customerId],
    queryFn: () => getStoreRecommendations(customerId),
    enabled: Boolean(customerId),
  });
}
