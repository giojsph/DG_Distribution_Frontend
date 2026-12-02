import { useMutation } from "@tanstack/react-query";
import { lookupInventory } from "../services/inventory";

/**
 * On-demand "find a product by case code / barcode". A mutation rather
 * than a query because it's a user-triggered search, not data a screen
 * depends on — and a miss is a 404 the caller wants to handle inline.
 */
export default function useLookupInventory({ onSuccess, onError } = {}) {
  return useMutation({
    mutationFn: lookupInventory,
    onSuccess,
    onError,
  });
}
