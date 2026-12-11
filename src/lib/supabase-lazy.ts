/**
 * The browser Supabase client is large (about 100 KB compressed with its auth code) and public pages only need it
 * to notice a signed-in owner. Importing it on demand keeps it out of the first download for everyone.
 */
export const loadSupabase = () => import("@/integrations/supabase/client").then((module) => module.supabase);
