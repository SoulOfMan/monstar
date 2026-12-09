import { describe, expect, it } from "vitest";
import { captchaVerdict } from "@/lib/captcha";

describe("reCAPTCHA v3 verdict", () => {
  it("passes a confirmed token at or above the minimum score", () => {
    expect(captchaVerdict({ success: true, score: 0.9, action: "join" }, "join")).toEqual({ ok: true, score: 0.9, why: null });
    expect(captchaVerdict({ success: true, score: 0.5, action: "download" }, "download").ok).toBe(true);
  });
  it("refuses a low score but keeps it for the record", () => {
    expect(captchaVerdict({ success: true, score: 0.3, action: "join" }, "join")).toEqual({ ok: false, score: 0.3, why: "low-score" });
  });
  it("refuses a token Google rejects, one issued for another form, or one with no score", () => {
    expect(captchaVerdict({ success: false, score: 0.9, action: "join" }, "join").ok).toBe(false);
    expect(captchaVerdict({ success: true, score: 0.9, action: "download" }, "join").ok).toBe(false);
    expect(captchaVerdict({ success: true, action: "join" }, "join").ok).toBe(false);
    expect(captchaVerdict({ success: true, score: 0.9, action: "join" }, "signin").ok).toBe(false);
    expect(captchaVerdict({ success: true, score: 0.9, action: "signin" }, "signin").ok).toBe(true);
  });
});
