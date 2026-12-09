import { describe, expect, it } from "vitest";
import { ensurePublicEnv } from "@/lib/public-env";

describe("public database settings", () => {
  it("fills in the public settings on a host that has none", () => {
    const env: Record<string, string | undefined> = {};
    const { url, key } = ensurePublicEnv(env);
    expect(url).toMatch(/^https:\/\/.+\.supabase\.co$/);
    expect(key).toMatch(/^sb_publishable_/);
    expect(env["SUPABASE_URL"]).toBe(url);
    expect(env["SUPABASE_PUBLISHABLE_KEY"]).toBe(key);
  });

  it("keeps the host's own settings and never invents the private key", () => {
    const env: Record<string, string | undefined> = { SUPABASE_URL: "https://own.supabase.co", SUPABASE_PUBLISHABLE_KEY: "own-key" };
    expect(ensurePublicEnv(env)).toEqual({ url: "https://own.supabase.co", key: "own-key" });
    expect(env["SUPABASE_SERVICE_ROLE_KEY"]).toBeUndefined();
  });
});
