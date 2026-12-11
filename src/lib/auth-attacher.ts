import { createMiddleware } from "@tanstack/react-start";
import { loadSupabase } from "./supabase-lazy";

// Sends the signed-in session's bearer token with every server function call;
// the server validates it in requireSupabaseAuth, so nothing here is trusted.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await (await loadSupabase()).auth.getSession();
  const token = data.session?.access_token;
  return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
});
