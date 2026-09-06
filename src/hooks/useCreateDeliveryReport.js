import { useMutation } from "@tanstack/react-query";
import { createDeliveryReport } from "../services/delivery";

// No query cache to invalidate — nothing in this app currently reads
// delivery reports back for the agent (see services/delivery.js for why:
// there's no "list my delivery reports" endpoint to refetch into).
export default function useCreateDeliveryReport({ onSuccess, onError } = {}) {
  return useMutation({
    mutationFn: createDeliveryReport,
    onSuccess,
    onError,
  });
}
