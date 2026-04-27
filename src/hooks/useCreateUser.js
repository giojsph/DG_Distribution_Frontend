import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createUser } from "../services/user";

/**
 * Create-user mutation. On success it invalidates the users list so the
 * table refetches automatically. Caller can pass extra onSuccess/onError
 * callbacks (e.g. close modal, show toast) without touching the
 * invalidation logic.
 */
export default function useCreateUser({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createUser,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
