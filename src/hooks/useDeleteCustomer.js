import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCustomer } from "../services/customer";

export default function useDeleteCustomer({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCustomer,
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(data, variables, context);
    },
    onError,
  });
}
