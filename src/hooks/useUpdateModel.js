import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateModel } from "../services/model";

/**
 * Update-model mutation. Call as:
 *   mutation.mutateAsync({ id, brandId, modelName, brandName })
 *
 * `brandName` is optional but strongly recommended — the PATCH response
 * returns `brand_id` only (no joined `brand_name`), and the table renders
 * `brand_name`. Passing it lets us patch the cache synchronously with the
 * fully-rendered row. If it's missing we fall back to invalidate so the
 * list refetches with the joined name from the server.
 *
 * Same setQueryData-first pattern as useUpdateBrand: avoid a wasted GET
 * when the response already carries everything the table needs.
 */
export default function useUpdateModel({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, brandId, modelName }) =>
      updateModel({ id, brandId, modelName }),
    onSuccess: (data, variables, context) => {
      const updated = data?.data;
      const brandName = variables?.brandName;

      if (updated?.id && brandName) {
        queryClient.setQueryData(
          ["models", { includeDeleted: false }],
          (prev) => patchModelInPayload(prev, updated.id, { ...updated, brand_name: brandName })
        );
      } else {
        // Unexpected shape or missing brand label — refetch to be safe.
        queryClient.invalidateQueries({ queryKey: ["models"] });
      }
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}

function patchModelInPayload(payload, id, patch) {
  if (!payload) return payload;
  const update = (arr) => arr.map((m) => (m.id === id ? { ...m, ...patch } : m));
  if (Array.isArray(payload)) return update(payload);
  if (Array.isArray(payload.data)) return { ...payload, data: update(payload.data) };
  if (Array.isArray(payload.result))
    return { ...payload, result: update(payload.result) };
  return payload;
}
