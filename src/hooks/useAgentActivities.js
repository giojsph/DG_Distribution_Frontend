import { useQuery } from "@tanstack/react-query";
import { getAgentActivities } from "../services/activity";

export default function useAgentActivities({ userId, visitDate } = {}) {
  return useQuery({
    queryKey: ["agent-activities", userId, visitDate],
    queryFn: () => getAgentActivities({ userId, visitDate }),
  });
}
