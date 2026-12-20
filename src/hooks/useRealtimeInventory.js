import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { connectSocket, disconnectSocket } from "../lib/socket";

/**
 * Live warehouse/store stock sync. The backend emits `warehouse:inventory`
 * (on admin add/deduct and DELIVERY transactions) and `store:inventory`
 * (on SALE/DELIVERY transactions and direct store-stock adjustments) to
 * every connected socket — there's no room-scoping by role, so any
 * authenticated user benefits, not just admins.
 *
 * Meant to be mounted once for the life of the authenticated shell
 * (DashboardLayout), not per-page — reconnecting on every navigation
 * would create gaps where an update could be missed.
 */
export default function useRealtimeInventory() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("connecting"); // "connecting" | "live" | "offline"

  useEffect(() => {
    const socket = connectSocket();

    const onOrderStatus = () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["performance"] });
      queryClient.invalidateQueries({ queryKey: ["quota"] });
    };
    const onConnect = () => {
      setStatus("live");
      // Recover changes made while this session was disconnected.
      onOrderStatus();
      queryClient.invalidateQueries({ queryKey: ["store-inventory"] });
    };
    const onDisconnect = () => setStatus("offline");
    const onConnectError = () => setStatus("offline");

    const onWarehouseInventory = () => {
      // Product list rows carry `stock` — invalidate broadly rather than
      // trying to patch every cached page/category combo by hand.
      queryClient.invalidateQueries({ queryKey: ["products"] });
    };

    const onStoreInventory = (payload) => {
      if (payload?.customer_id) {
        queryClient.invalidateQueries({ queryKey: ["store-inventory", payload.customer_id] });
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("warehouse:inventory", onWarehouseInventory);
    socket.on("store:inventory", onStoreInventory);
    socket.on("order:status", onOrderStatus);

    // DashboardLayout mounts this hook exactly once per session (it's a
    // layout route, not remounted on nested navigation) and always right
    // after login, so the socket is reliably not-yet-connected here — the
    // "connect" listener above is what flips status to "live", no need to
    // separately sync an already-connected case.

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("warehouse:inventory", onWarehouseInventory);
      socket.off("store:inventory", onStoreInventory);
      socket.off("order:status", onOrderStatus);
      disconnectSocket();
    };
  }, [queryClient]);

  return status;
}
