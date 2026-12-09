import { captchaVerdict, type CaptchaAction, type CaptchaReply } from "./captcha";

// Both keys must be set for the check to switch on, so a half-configured host never locks the forms.
export function captchaKeys() {
  const siteKey = process.env["RECAPTCHA_SITE_KEY"] ?? "";
  const secret = process.env["RECAPTCHA_SECRET_KEY"] ?? "";
  return siteKey && secret ? { siteKey, secret } : null;
}

/** Verifies a form's token with Google. Without keys the check is off and every submission passes with no score. */
export async function checkCaptcha(token: string, action: CaptchaAction) {
  const keys = captchaKeys();
  if (!keys) return { ok: true, score: null };
  if (!token) return { ok: false, score: null };
  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: keys.secret, response: token }),
    });
    if (!response.ok) return { ok: false, score: null };
    const reply = (await response.json()) as CaptchaReply;
    const verdict = captchaVerdict(reply, action);
    // Logged (no personal details) so a refused form can be explained later.
    if (!verdict.ok) console.warn("Spam check refused a form:", JSON.stringify({ action, score: verdict.score, reply }));
    return verdict;
  } catch {
    return { ok: false, score: null };
  }
}
