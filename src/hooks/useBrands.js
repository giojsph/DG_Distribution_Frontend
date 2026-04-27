import { useQuery } from "@tanstack/react-query";
import { getBrands } from "../services/brand";

/**
 * Brands list query. The endpoint returns a flat array under `result` with
 * no pagination meta, so this hook stays simple — no page/limit params.
 * Key is `['brands']` to match the invalidation already fired by
 * useCreateBrand on successful creates.
 */
export default function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: getBrands,
  });
}
