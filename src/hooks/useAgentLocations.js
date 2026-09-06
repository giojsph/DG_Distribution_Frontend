import { useQuery } from "@tanstack/react-query";
import { getAgentLocations } from "../services/activity";

export default function useAgentLocations({ userId, from, to } = {}) {
  return useQuery({
    queryKey: ["agent-locations", userId, from, to],
    queryFn: () => getAgentLocations({ userId, from, to }),
  });
}
