import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { ensurePublicEnv } from './public-env';
export function publicDatabase() {
  // Public connection details are safe to embed, so public pages work on hosts that were not given them.
  const { url, key } = ensurePublicEnv(process.env, import.meta.env);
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
