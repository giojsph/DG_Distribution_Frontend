import { useQuery } from "@tanstack/react-query";
import { getStoreInventory } from "../services/storeInventory";

export default function useStoreInventory(customerId) {
  return useQuery({
    queryKey: ["store-inventory", customerId],
    queryFn: () => getStoreInventory(customerId),
    enabled: Boolean(customerId),
  });
}
