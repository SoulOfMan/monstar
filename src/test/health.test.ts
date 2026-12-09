import { describe, expect, it } from "vitest";
import { captchaVerdict } from "@/lib/captcha";
import { captchaFault, emailVerdict } from "@/lib/health";
import { missingJoinKeys } from "@/lib/join-code";

describe("site check: naming what stops people joining", () => {
  it("names each key a host is missing, and none when both are set", () => {
    expect(missingJoinKeys({})).toEqual(["SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"]);
    expect(missingJoinKeys({ SUPABASE_SERVICE_ROLE_KEY: "x", RESEND_API_KEY: " " })).toEqual(["RESEND_API_KEY"]);
    expect(missingJoinKeys({ SUPABASE_SERVICE_ROLE_KEY: "x", RESEND_API_KEY: "y" })).toEqual([]);
  });

  it("says why the spam check refused: rejected token, other form, or too low a score", () => {
    expect(captchaVerdict({ success: false, "error-codes": ["invalid-input-secret"] }, "join").why).toBe("rejected");
    expect(captchaVerdict({ success: true, score: 0.9, action: "download" }, "join").why).toBe("wrong-action");
    expect(captchaVerdict({ success: true, score: 0.3, action: "join" }, "join").why).toBe("low-score");
  });

  it("explains each spam check refusal in the owner's terms", () => {
    expect(captchaFault("no-token", null, [])).toContain("allowed list");
    expect(captchaFault("low-score", 0.3, [])).toContain("0.3");
    expect(captchaFault("rejected", null, ["invalid-input-secret"])).toContain("RECAPTCHA_SECRET_KEY");
  });

  it("passes the email key only when the sending address is on a verified domain", () => {
    const domains = { data: [{ name: "monstar.com.ng", status: "verified" }, { name: "old.example", status: "pending" }] };
    expect(emailVerdict("hello@monstar.com.ng", 200, domains).level).toBe("ok");
    expect(emailVerdict("hello@old.example", 200, domains).level).toBe("fault");
    expect(emailVerdict("hello@elsewhere.com", 200, domains).text).toContain("elsewhere.com");
    expect(emailVerdict("hello@monstar.com.ng", 401, { name: "invalid_api_key" }).text).toContain("RESEND_API_KEY");
    expect(emailVerdict("hello@monstar.com.ng", 401, { name: "restricted_api_key" }).level).toBe("note");
  });
});
