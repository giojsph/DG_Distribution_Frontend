import { io } from "socket.io-client";
import { getToken } from "../services/auth";

// Lazily-created singleton — one connection for the whole authenticated
// session, established once in DashboardLayout rather than per-page, so
// switching between admin screens doesn't tear down and reopen it.
let socket = null;

function getSocket() {
  if (socket) return socket;

  const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000";

  socket = io(baseURL, {
    autoConnect: false,
    withCredentials: true,
    // A function (not a plain object) so a reconnect attempt after the
    // access token has been refreshed picks up the new one instead of
    // replaying whatever was current when the socket was first created.
    auth: (cb) => cb({ token: getToken() }),
  });

  return socket;
}

export function connectSocket() {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  socket?.disconnect();
}
