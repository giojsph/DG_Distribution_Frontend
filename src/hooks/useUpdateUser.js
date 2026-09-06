import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateUser } from "../services/user";

export default function useUpdateUser({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUser,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
