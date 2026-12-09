// Rules for the emailed code that confirms a new member. Pure functions shared by the server and its tests.
export const CODE_MINUTES = 10;
export const MAX_TRIES = 5;
export const RESEND_SECONDS = 60;

export const isCode = (value: string) => /^\d{6}$/.test(value);

/** Six digits from a random number, keeping leading zeros. */
export const makeCode = (random: number) => String(Math.abs(Math.trunc(random)) % 1_000_000).padStart(6, "0");

/** Codes are stored scrambled, tied to their own pending row, so the stored value is useless elsewhere. */
export async function hashCode(id: string, code: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${id}:${code}`));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** What a request for a code does: nothing for someone already on the list, nothing during the cooldown, otherwise send. */
export function requestVerdict(input: { member: boolean; lastSentAt: string | null; now: number }) {
  if (input.member) return "silent" as const;
  if (input.lastSentAt && input.now - Date.parse(input.lastSentAt) < RESEND_SECONDS * 1000) return "wait" as const;
  return "send" as const;
}

/** Whether a typed code confirms the sign-up. Expiry and the try limit win over a correct code. */
export function codeVerdict(input: { expiresAt: string; attempts: number; matches: boolean; now: number }) {
  if (input.now >= Date.parse(input.expiresAt)) return "expired" as const;
  if (input.attempts >= MAX_TRIES) return "locked" as const;
  return input.matches ? ("ok" as const) : ("invalid" as const);
}

/** The keys a host needs before anyone can join: the private database key and the email key. Returns the missing names. */
export const JOIN_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"] as const;
export const missingJoinKeys = (env: Record<string, string | undefined>) => JOIN_KEYS.filter((name) => !env[name]?.trim());
