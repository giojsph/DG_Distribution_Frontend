import { useQuery } from "@tanstack/react-query";
import { getUserQuotaProgress } from "../services/quota";

export default function useUserQuotaProgress(userId, { from, to } = {}) {
  return useQuery({
    queryKey: ["quota", "user", userId, from, to],
    queryFn: () => getUserQuotaProgress(userId, { from, to }),
    enabled: Boolean(userId),
  });
}
