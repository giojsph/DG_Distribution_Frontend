import { useQuery } from "@tanstack/react-query";
import { getModels } from "../services/model";

/**
 * Models list query. Mirrors useBrands — single key, no pagination params,
 * since the endpoint returns a flat array under `data`. The
 * `includeDeleted` flag is part of the cache key so toggling it later
 * (e.g. for an admin "show archived" view) gets a separate cache entry.
 */
export default function useModels({ includeDeleted = false } = {}) {
  return useQuery({
    queryKey: ["models", { includeDeleted }],
    queryFn: () => getModels({ includeDeleted }),
  });
}
