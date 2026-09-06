import { useQuery } from "@tanstack/react-query";
import { getMyQuotaProgress } from "../services/quota";

export default function useMyQuotaProgress({ from, to } = {}) {
  return useQuery({
    queryKey: ["quota", "mine", from, to],
    queryFn: () => getMyQuotaProgress({ from, to }),
  });
}
