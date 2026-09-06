import { useMutation, useQueryClient } from "@tanstack/react-query";
import { activateUser, deactivateUser } from "../services/user";

/**
 * Activate/deactivate a user. Call as:
 *   mutation.mutateAsync({ id, active: true | false })
 *
 * No optimistic update here (unlike promo toggling) — deactivating a user
 * makes them drop out of the list entirely on refetch (the backend's
 * GET /api/users/ only ever returns isActive:true rows), so the honest
 * result is just "row disappears after the mutation settles," not a
 * badge flip.
 */
export default function useToggleUserActive({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, active }) => (active ? activateUser(id) : deactivateUser(id)),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
