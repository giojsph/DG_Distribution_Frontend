import { useQuery } from "@tanstack/react-query";
import { getTransactionsByStoreVisit } from "../services/transaction";

export default function useTransactionsByStoreVisit(storeVisitId, { enabled = true } = {}) {
  return useQuery({
    queryKey: ["transactions", "store-visit", storeVisitId],
    queryFn: () => getTransactionsByStoreVisit(storeVisitId),
    enabled: Boolean(storeVisitId) && enabled,
  });
}
