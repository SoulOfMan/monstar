// Google reCAPTCHA v3 (score based): rules shared by the server check and its tests.
export const CAPTCHA_MIN_SCORE = 0.5;
export type CaptchaAction = "join" | "download" | "signin" | "rate";
export type CaptchaReply = { success?: boolean; score?: number; action?: string; hostname?: string; "error-codes"?: string[] };
/** Why a form was refused: "no-token" and "unreachable" happen before Google gives a verdict. */
export type CaptchaWhy = "no-token" | "unreachable" | "rejected" | "wrong-action" | "no-score" | "low-score";

/** A submission passes only when Google confirms the token, for the form it was issued on, at or above the minimum score. */
export function captchaVerdict(reply: CaptchaReply, action: CaptchaAction, minScore = CAPTCHA_MIN_SCORE) {
  const score = typeof reply.score === "number" && reply.score >= 0 && reply.score <= 1 ? Math.round(reply.score * 100) / 100 : null;
  const why: CaptchaWhy | null = reply.success !== true ? "rejected" : reply.action !== action ? "wrong-action"
    : score === null ? "no-score" : score < minScore ? "low-score" : null;
  return { ok: why === null, score, why };
}
