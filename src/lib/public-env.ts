// The site's public database address and public key. Both are safe to embed (the browser already has them),
// so hosts that were never given these two settings, such as Vercel, still work. The private key is never here.
const PUBLIC_URL = "https://bmkojuyetlgecahtpkap.supabase.co";
const PUBLIC_KEY = "sb_publishable_UxzqzyE0ilwjevlTHm5lBA_S9DQaVD_";

type Env = Record<string, string | undefined>;

/** Fills in the two public connection settings when the host did not provide them; never overwrites a set value. */
export function ensurePublicEnv(env: Env, built: Env = {}) {
  env["SUPABASE_URL"] ||= built["VITE_SUPABASE_URL"] || PUBLIC_URL;
  env["SUPABASE_PUBLISHABLE_KEY"] ||= built["VITE_SUPABASE_PUBLISHABLE_KEY"] || PUBLIC_KEY;
  return { url: env["SUPABASE_URL"], key: env["SUPABASE_PUBLISHABLE_KEY"] };
}
