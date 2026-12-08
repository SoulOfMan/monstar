// Google reCAPTCHA v3 (score based): rules shared by the server check and its tests.
export const CAPTCHA_MIN_SCORE = 0.5;
export type CaptchaAction = "join" | "download" | "signin";
export type CaptchaReply = { success?: boolean; score?: number; action?: string };

/** A submission passes only when Google confirms the token, for the form it was issued on, at or above the minimum score. */
export function captchaVerdict(reply: CaptchaReply, action: CaptchaAction, minScore = CAPTCHA_MIN_SCORE) {
  const score = typeof reply.score === "number" && reply.score >= 0 && reply.score <= 1 ? Math.round(reply.score * 100) / 100 : null;
  return { ok: reply.success === true && reply.action === action && score !== null && score >= minScore, score };
}
