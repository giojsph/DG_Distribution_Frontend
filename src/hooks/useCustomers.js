import { useQuery } from "@tanstack/react-query";
import { getCustomers } from "../services/customer";

/**
 * Customers list query. Status is part of the cache key so each filter
 * variant gets its own entry — toggling between active/inactive/all
 * stays instant after the first fetch.
 */
export default function useCustomers({ status = "active" } = {}) {
  return useQuery({
    queryKey: ["customers", { status }],
    queryFn: () => getCustomers({ status }),
  });
}
