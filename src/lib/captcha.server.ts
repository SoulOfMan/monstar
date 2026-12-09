import { captchaVerdict, type CaptchaAction, type CaptchaReply, type CaptchaWhy } from "./captcha";

// Both keys must be set for the check to switch on, so a half-configured host never locks the forms.
export function captchaKeys() {
  const siteKey = process.env["RECAPTCHA_SITE_KEY"] ?? "";
  const secret = process.env["RECAPTCHA_SECRET_KEY"] ?? "";
  return siteKey && secret ? { siteKey, secret } : null;
}

// Logged with no personal details, so a refused form can be explained later.
function refused(action: CaptchaAction, why: CaptchaWhy, score: number | null, codes: string[] = []) {
  console.warn("Spam check refused a form:", JSON.stringify({ action, why, score, codes }));
  return { ok: false, score, why, codes };
}

/** Verifies a form's token with Google. Without keys the check is off and every submission passes with no score. */
export async function checkCaptcha(token: string, action: CaptchaAction): Promise<{ ok: boolean; score: number | null; why: CaptchaWhy | null; codes: string[] }> {
  const keys = captchaKeys();
  if (!keys) return { ok: true, score: null, why: null, codes: [] };
  if (!token) return refused(action, "no-token", null);
  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: keys.secret, response: token }),
    });
    if (!response.ok) return refused(action, "unreachable", null);
    const reply = (await response.json()) as CaptchaReply;
    const verdict = captchaVerdict(reply, action);
    const codes = Array.isArray(reply["error-codes"]) ? reply["error-codes"].map(String) : [];
    return verdict.why ? refused(action, verdict.why, verdict.score, codes) : { ...verdict, codes };
  } catch {
    return refused(action, "unreachable", null);
  }
}
