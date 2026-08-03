import { useQuery } from "@tanstack/react-query";
import { getStoreVisits } from "../services/storeVisit";

export default function useStoreVisits() {
  return useQuery({
    queryKey: ["store-visits"],
    queryFn: getStoreVisits,
  });
}
