import { useQuery } from "@tanstack/react-query";
import { getTerritories } from "../services/customer";

/**
 * Distinct customer territories with active store counts
 * (`{ data: [{ territory, store_count }] }`). Admin-only endpoint — pass
 * `enabled: false` from screens an agent could reach.
 */
export default function useTerritories({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["territories"],
    queryFn: getTerritories,
    enabled,
  });
}
