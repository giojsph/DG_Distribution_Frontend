import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getOrders } from "../services/order";

/**
 * Admin orders list. Filters + page are part of the key so each combo
 * caches separately; `keepPreviousData` keeps the table steady while the
 * next page/filter loads.
 */
export default function useOrders({ from, to, customerId, userId, status, page = 1, limit = 25 } = {}) {
  return useQuery({
    queryKey: ["orders", { from, to, customerId, userId, status, page, limit }],
    queryFn: () => getOrders({ from, to, customerId, userId, status, page, limit }),
    placeholderData: keepPreviousData,
  });
}
