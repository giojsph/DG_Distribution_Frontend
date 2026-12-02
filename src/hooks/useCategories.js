import { useQuery } from "@tanstack/react-query";
import { getCategories } from "../services/category";

/**
 * Product categories (`{ data: [{ id, name }] }`). Categories rarely
 * change, so the global staleTime is plenty; create/update invalidate
 * the `['categories']` key.
 */
export default function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });
}
