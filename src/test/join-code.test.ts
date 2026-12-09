import { describe, expect, it } from "vitest";
import { codeVerdict, hashCode, isCode, makeCode, requestVerdict } from "@/lib/join-code";
import { codeEmail } from "@/lib/email";

const now = Date.parse("2026-12-09T21:00:00Z");
const inTenMinutes = "2026-12-09T21:10:00Z";

describe("joining with an emailed code", () => {
  it("makes six-digit codes, keeping leading zeros", () => {
    expect(makeCode(42)).toBe("000042");
    expect(makeCode(4_123_456_789)).toBe("456789");
    expect(isCode("000042")).toBe(true);
    expect(isCode("12345")).toBe(false);
    expect(isCode("12345a")).toBe(false);
  });

  it("accepts the right code and refuses a wrong one", () => {
    expect(codeVerdict({ expiresAt: inTenMinutes, attempts: 0, matches: true, now })).toBe("ok");
    expect(codeVerdict({ expiresAt: inTenMinutes, attempts: 0, matches: false, now })).toBe("invalid");
  });

  it("stops working after 10 minutes, even with the right code", () => {
    expect(codeVerdict({ expiresAt: inTenMinutes, attempts: 0, matches: true, now: Date.parse(inTenMinutes) })).toBe("expired");
  });

  it("needs a new code after 5 wrong tries, even if the sixth is right", () => {
    expect(codeVerdict({ expiresAt: inTenMinutes, attempts: 4, matches: true, now })).toBe("ok");
    expect(codeVerdict({ expiresAt: inTenMinutes, attempts: 5, matches: true, now })).toBe("locked");
  });

  it("sends nothing to someone already on the list, and waits 60 seconds between codes", () => {
    expect(requestVerdict({ member: true, lastSentAt: null, now })).toBe("silent");
    expect(requestVerdict({ member: false, lastSentAt: null, now })).toBe("send");
    expect(requestVerdict({ member: false, lastSentAt: "2026-12-09T20:59:30Z", now })).toBe("wait");
    expect(requestVerdict({ member: false, lastSentAt: "2026-12-09T20:59:00Z", now })).toBe("send");
  });

  it("stores a code scrambled and tied to its own pending sign-up", async () => {
    const hash = await hashCode("row-1", "123456");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("123456");
    expect(await hashCode("row-2", "123456")).not.toBe(hash);
  });

  it("always puts the code in the email, even when the wording leaves it out", () => {
    const settings = { email_from_address: "hello@monstar.com.ng", email_code_subject: "Confirm", email_code_text: "Hi {name}" };
    const email = codeEmail(settings, { name: "Ada", email: "ada@example.com" }, "654321");
    expect(email?.to).toBe("ada@example.com");
    expect(email?.text).toContain("654321");
  });
});
