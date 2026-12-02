import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getStoreVisits } from "../services/storeVisit";

/**
 * Admin list of assigned routes. Optional `{ from, to, territory }`
 * filters are applied server-side and are part of the cache key; the
 * unfiltered call keeps its original `['store-visits', {}]`-prefixed
 * shape so existing invalidations (`['store-visits']`) still hit it.
 */
export default function useStoreVisits({ from = "", to = "", territory = "" } = {}) {
  return useQuery({
    queryKey: ["store-visits", { from, to, territory }],
    queryFn: () => getStoreVisits({ from, to, territory }),
    placeholderData: keepPreviousData,
  });
}
