import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export function publicDatabase() {
  // Public connection details are safe to embed and match the browser client. This keeps
  // public pages working on hosts such as Vercel even when only the private admin key is configured there.
  const url = process.env['SUPABASE_URL'] ?? import.meta.env['VITE_SUPABASE_URL'] ?? 'https://bmkojuyetlgecahtpkap.supabase.co';
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] ?? import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ?? 'sb_publishable_UxzqzyE0ilwjevlTHm5lBA_S9DQaVD_';
  if (!url || !key) throw new Error('Database unavailable.');
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}
