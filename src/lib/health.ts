// Wording for the admin "Site check": turns each technical outcome into a line the owner can act on. Pure functions.
import { CAPTCHA_MIN_SCORE, type CaptchaWhy } from "./captcha";

export type CheckLevel = "ok" | "fault" | "note";
export type CheckItem = { id: string; label: string; level: CheckLevel; text: string };

const HOSTING = "Add it in the hosting settings for Production, then redeploy.";
export const missingKeyText = (name: string) => `${name} is missing on this copy of the site. ${HOSTING}`;

/** What a refused spam check means and what fixes it. */
export function captchaFault(why: CaptchaWhy, score: number | null, codes: readonly string[]) {
  if (why === "no-token") return "Your browser did not get a token from Google. Either something in the browser is blocking Google (an ad blocker or privacy setting), or this web address is not on the allowed list for your reCAPTCHA keys. Add the address shown above under Domains in Google reCAPTCHA.";
  if (why === "unreachable") return "This site could not reach Google to verify the token. Run the check again in a minute.";
  if (why === "low-score") return `Google scored this browser ${score ?? 0}; the forms need ${CAPTCHA_MIN_SCORE} or more, so a visitor with this score is turned away.`;
  if (why === "rejected") {
    if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) return "Google rejected the secret key (RECAPTCHA_SECRET_KEY). It does not belong with the site key, or was copied incompletely.";
    if (codes.includes("timeout-or-duplicate")) return "The token had expired before it was checked. Run the check again.";
    return `Google refused the token (${codes.join(", ") || "no reason given"}).`;
  }
  return "Google's reply did not match this form. Check that the keys are for reCAPTCHA v3 (score based), not v2.";
}

const domainOf = (address: string) => address.trim().toLowerCase().split("@")[1] ?? "";

/** Reads the email service's list of sender domains and says whether the site's sending address can be used. */
export function emailVerdict(from: string, status: number, body: unknown): { level: CheckLevel; text: string } {
  const reply = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  if (status === 401 || status === 403) {
    // A key limited to sending is accepted by the service but may not read the domain list.
    if (reply["name"] === "restricted_api_key") return { level: "note", text: "The email key is accepted, but it is limited to sending, so the sender domain could not be checked here. Use \"Send me a test code\" below to prove it." };
    return { level: "fault", text: "The email service did not accept the email key (RESEND_API_KEY). Copy it again from the email service and redeploy." };
  }
  if (status !== 200) return { level: "fault", text: `The email service answered with an error (${status}). Run the check again in a minute.` };
  const domain = domainOf(from);
  const list = Array.isArray(reply["data"]) ? (reply["data"] as Record<string, unknown>[]) : [];
  const match = list.find((item) => typeof item["name"] === "string" && (domain === item["name"] || domain.endsWith(`.${item["name"]}`)));
  if (!match) return { level: "fault", text: `The email key is accepted, but ${domain || "the sending address"} is not a domain in that email account, so messages from ${from || "it"} are refused. Change the sending address under Site text → Emails, or use the key from the account that owns the domain.` };
  if (match["status"] !== "verified") return { level: "fault", text: `The email key is accepted, but ${String(match["name"])} is not verified yet in the email service (${String(match["status"])}).` };
  return { level: "ok", text: `The email key is accepted and ${String(match["name"])} is verified for sending.` };
}
