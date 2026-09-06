import { useQuery } from "@tanstack/react-query";
import { getAssignedRoutes } from "../services/storeVisit";

export default function useMyStoreVisits(userId, visitDate) {
  return useQuery({
    queryKey: ["store-visits", "mine", userId, visitDate],
    queryFn: () => getAssignedRoutes(userId, { visitDate }),
    enabled: Boolean(userId),
  });
}
