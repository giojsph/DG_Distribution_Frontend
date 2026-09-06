import { useQuery } from "@tanstack/react-query";
import { getMe } from "../services/user";
import useAuth from "./useAuth";

/**
 * The logged-in user's profile (name/email), fetched from the backend since
 * the JWT itself doesn't carry them. Disabled until useAuth confirms a
 * session exists, so it doesn't fire (and 401) on the login screen.
 */
export default function useCurrentUser() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ["users", "me"],
    queryFn: getMe,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}
