import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getUsers } from "../services/user";

/**
 * Paginated users query. `keepPreviousData` makes pagination feel smooth —
 * the previous page stays visible until the next page lands, so the table
 * doesn't flash empty between fetches.
 */
export default function useUsers(page = 1, limit = 10) {
  return useQuery({
    queryKey: ["users", page, limit],
    queryFn: () => getUsers({ page, limit }),
    placeholderData: keepPreviousData,
  });
}
