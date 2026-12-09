import { z } from "zod";
import { CODE_MINUTES, codeVerdict, hashCode, makeCode, missingJoinKeys, requestVerdict } from "./join-code";

const profileSchema = z.object({
  name: z.string(), email: z.string(), audience: z.string().nullable(),
  phone: z.string(), country: z.string(), social: z.string(),
});
const pinSchema = z.object({
  city: z.string().nullable(), country: z.string(), country_code: z.string(), latitude: z.number(), longitude: z.number(),
});
type Profile = z.infer<typeof profileSchema>;

/** True when this host can run the confirm-by-code sign-up: it needs the private database key and the email key. */
export function joinAvailable() {
  const missing = missingJoinKeys(process.env);
  // Names only, never values: this is what tells the owner which key the host lacks.
  if (missing.length > 0) console.error(`Joining is unavailable on this host: missing ${missing.join(", ")}.`);
  return missing.length === 0;
}

/** Step 1: keeps the sign-up aside and emails a code. Answers the same for members and non-members.
 * "unavailable" means this host lacks a key it needs, which says nothing about the person. */
export async function requestCode(profile: Profile, onMap: boolean, score: number | null) {
  if (!joinAvailable()) return "unavailable" as const;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [member, waiting] = await Promise.all([
    supabaseAdmin.from("community_signups").select("id").eq("email", profile.email).maybeSingle(),
    supabaseAdmin.from("signup_codes").select("last_sent_at").eq("email", profile.email).maybeSingle(),
  ]);
  if (member.error || waiting.error) return "failed" as const;
  const verdict = requestVerdict({ member: Boolean(member.data), lastSentAt: waiting.data?.last_sent_at ?? null, now: Date.now() });
  if (verdict !== "send") return "ok" as const;
  // The map spot is chosen now, on the server, from where the form was sent; the browser never supplies it.
  const { pickFanPin } = await import("./fan-pins.server");
  const pin = pickFanPin(onMap, profile.country);
  const id = crypto.randomUUID();
  const code = makeCode(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0);
  await supabaseAdmin.from("signup_codes").delete().eq("email", profile.email);
  const { error } = await supabaseAdmin.from("signup_codes").insert({
    id, email: profile.email, code_hash: await hashCode(id, code), profile, pin, captcha_score: score,
    expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
  });
  if (error) return "failed" as const;
  const { sendCodeEmail } = await import("./email.server");
  if (await sendCodeEmail({ name: profile.name, email: profile.email }, code)) return "ok" as const;
  await supabaseAdmin.from("signup_codes").delete().eq("id", id);
  return "failed" as const;
}

/** Step 2: a correct code adds the member, drops their pin and sends the welcome and the owner's notice. */
export async function confirmCode(email: string, code: string) {
  if (!joinAvailable()) return { ok: false as const, reason: "failed" as const };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin.from("signup_codes")
    .select("id, code_hash, profile, pin, attempts, captcha_score, expires_at").eq("email", email).maybeSingle();
  if (error || !row) return { ok: false as const, reason: "invalid" as const };
  const verdict = codeVerdict({ expiresAt: row.expires_at, attempts: row.attempts, matches: (await hashCode(row.id, code)) === row.code_hash, now: Date.now() });
  if (verdict === "expired" || verdict === "locked") {
    await supabaseAdmin.from("signup_codes").delete().eq("id", row.id);
    return { ok: false as const, reason: "expired" as const };
  }
  if (verdict === "invalid") {
    await supabaseAdmin.from("signup_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    return { ok: false as const, reason: "invalid" as const };
  }
  const profile = profileSchema.safeParse(row.profile);
  if (!profile.success) return { ok: false as const, reason: "expired" as const };
  // Removing the pending row first means a code can only ever be used once.
  const { data: used } = await supabaseAdmin.from("signup_codes").delete().eq("id", row.id).select("id");
  if (!used?.length) return { ok: false as const, reason: "expired" as const };
  const { error: saveError } = await supabaseAdmin.from("community_signups").insert({ ...profile.data, captcha_score: row.captcha_score });
  if (saveError && saveError.code !== "23505") return { ok: false as const, reason: "failed" as const };
  if (!saveError) {
    const pin = pinSchema.safeParse(row.pin);
    if (pin.success) {
      const { error: pinError } = await supabaseAdmin.from("fan_pins").insert(pin.data);
      if (pinError) console.error("Fan pin was not saved:", pinError.message);
    }
    const { sendJoinEmails } = await import("./email.server");
    await sendJoinEmails(profile.data);
  }
  return { ok: true as const };
}
