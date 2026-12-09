import { captchaFault, emailVerdict, missingKeyText, type CheckItem } from "./health";
import { emailRoute, sender } from "./email";

// Proves the private key by doing what joining does: writing to the table only that key may touch, then removing the row.
async function databaseCheck(): Promise<CheckItem> {
  const item = { id: "database", label: "Private database key" };
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]?.trim()) return { ...item, level: "fault", text: missingKeyText("SUPABASE_SERVICE_ROLE_KEY") };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const { error } = await supabaseAdmin.from("signup_codes").insert({
      id, email: `site-check-${id}@invalid.example`, code_hash: "site-check", profile: {}, expires_at: new Date().toISOString(),
    });
    if (error) return { ...item, level: "fault", text: `The database did not accept the private key (${error.message || "no reason given"}). Make sure SUPABASE_SERVICE_ROLE_KEY holds the secret key, not the publishable one, with no spaces around it.` };
    await supabaseAdmin.from("signup_codes").delete().eq("id", id);
    return { ...item, level: "ok", text: "The private key is present and the database accepts it, so codes, members and fan map pins can be saved." };
  } catch (error) {
    return { ...item, level: "fault", text: `The database could not be reached with the private key (${error instanceof Error ? error.message : "unknown error"}).` };
  }
}

async function emailCheck(): Promise<CheckItem> {
  const item = { id: "email", label: "Email key and sender" };
  const route = emailRoute(process.env);
  if (!route) return { ...item, level: "fault", text: missingKeyText("RESEND_API_KEY") };
  try {
    const { emailSettings } = await import("./email.server");
    const settings = await emailSettings();
    if (!sender(settings)) return { ...item, level: "fault", text: "The sending address under Site text → Emails is empty or not a valid email address, so no email can be sent." };
    const response = await fetch(route.url.replace(/\/emails$/, "/domains"), { headers: route.headers });
    const body: unknown = await response.json().catch(() => null);
    return { ...item, ...emailVerdict(settings["email_from_address"] ?? "", response.status, body) };
  } catch (error) {
    return { ...item, level: "fault", text: `The email service could not be reached (${error instanceof Error ? error.message : "unknown error"}).` };
  }
}

async function captchaCheck(token: string): Promise<CheckItem> {
  const item = { id: "captcha", label: "Spam check" };
  const missing = ["RECAPTCHA_SITE_KEY", "RECAPTCHA_SECRET_KEY"].filter((name) => !process.env[name]);
  if (missing.length > 0) return { ...item, level: "note", text: `The spam check is off on this copy of the site (${missing.join(" and ")} missing), so forms are accepted without it.` };
  const { checkCaptcha } = await import("./captcha.server");
  const verdict = await checkCaptcha(token, "join");
  return verdict.why
    ? { ...item, level: "fault", text: captchaFault(verdict.why, verdict.score, verdict.codes) }
    : { ...item, level: "ok", text: `Both keys work, and Google scored this browser ${verdict.score ?? "—"} (the forms need 0.5 or more).` };
}

async function pinCheck(): Promise<CheckItem> {
  const item = { id: "pin", label: "Fan map pins" };
  const { pickFanPin } = await import("./fan-pins.server");
  const here = pickFanPin(true, "");
  if (here) return { ...item, level: "ok", text: `This host reports roughly where a visitor is (yours shows as ${here.city ? `${here.city}, ` : ""}${here.country}), so new members get a pin near their city. Pins are saved with the private database key above.` };
  return pickFanPin(true, "Nigeria")
    ? { ...item, level: "note", text: "This host does not report where visitors are, so a new member's pin lands in the middle of the country they pick; someone who picks no country gets no pin." }
    : { ...item, level: "fault", text: "A pin could not be chosen even for a known country." };
}

/** Runs every link in the join chain on this copy of the site. Reports faults in plain words and never a key's value. */
export async function siteCheck(captchaToken: string) {
  return Promise.all([databaseCheck(), emailCheck(), captchaCheck(captchaToken), pinCheck()]);
}
