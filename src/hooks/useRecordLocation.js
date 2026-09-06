import { useMutation } from "@tanstack/react-query";
import { recordLocation } from "../services/activity";

// No cache to invalidate — this is fire-and-forget alongside check-in,
// only ever read back on the admin activity page (a separate query).
export default function useRecordLocation({ onSuccess, onError } = {}) {
  return useMutation({
    mutationFn: recordLocation,
    onSuccess,
    onError,
  });
}
