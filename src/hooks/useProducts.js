import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getProducts } from "../services/product";

/**
 * Products list query. Pagination + optional category filter are part of
 * the cache key so each page/filter combo gets its own entry.
 *
 * `keepPreviousData` keeps the previous page visible while the next one
 * loads — feels noticeably smoother than blanking the table on every
 * page click.
 */
export default function useProducts({ page = 1, limit = 10, category = "", status = "active" } = {}) {
  return useQuery({
    queryKey: ["products", { page, limit, category, status }],
    queryFn: () => getProducts({ page, limit, category, status }),
    placeholderData: keepPreviousData,
  });
}
