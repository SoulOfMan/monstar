import { describe, expect, it } from "vitest";
import { downloadEmail, emailRoute, ownerNotice, sender, welcomeEmail } from "@/lib/email";

const settings = {
  email_from_name: "MonStar", email_from_address: "hello@monstar.com.ng", email_notify_address: "owner@example.com",
  email_welcome_subject: "Welcome, {name}", email_welcome_heading: "You're in", email_welcome_text: "Glad to have you, {name}.", email_welcome_button: "Browse",
  email_download_subject: "Your download: {title}", email_download_text: "Here is {title}.", email_download_button: "Download",
};
const member = { name: "Ada <b>", email: "ada@example.com" };

describe("emails", () => {
  it("is off on a host with no email key", () => {
    expect(emailRoute({})).toBeNull();
  });

  it("uses the gateway on Lovable and the service directly elsewhere", () => {
    expect(emailRoute({ RESEND_API_KEY: "k", LOVABLE_API_KEY: "l" })?.url).toContain("connector-gateway.lovable.dev/resend/emails");
    const direct = emailRoute({ RESEND_API_KEY: "k" });
    expect(direct?.url).toBe("https://api.resend.com/emails");
    expect(direct?.headers.Authorization).toBe("Bearer k");
  });

  it("sends nothing without a valid sender address", () => {
    expect(sender({ ...settings, email_from_address: "" })).toBeNull();
    expect(welcomeEmail({ ...settings, email_from_address: "not-an-address" }, member, "https://x.test")).toBeNull();
  });

  it("welcomes a new member by name and never lets a name inject markup or header lines", () => {
    const email = welcomeEmail(settings, { name: "Ada <b>\nBcc: x@y.z", email: "ada@example.com" }, "https://x.test");
    expect(email?.to).toBe("ada@example.com");
    expect(email?.from).toBe('"MonStar" <hello@monstar.com.ng>');
    expect(email?.subject).not.toMatch(/[\r\n]/);
    expect(email?.html).toContain("Ada &lt;b&gt;");
    expect(email?.html).not.toContain("<b>");
    expect(email?.html).toContain('href="https://x.test/downloads"');
  });

  it("switches an email off when its subject is empty", () => {
    expect(welcomeEmail({ ...settings, email_welcome_subject: "" }, member, "https://x.test")).toBeNull();
    expect(downloadEmail({ ...settings, email_download_subject: " " }, { ...member, title: "Kit", url: "https://f.test/a" })).toBeNull();
  });

  it("emails the download link with the resource title, and only a secure link", () => {
    const email = downloadEmail(settings, { ...member, title: "Afro Kit", url: "https://f.test/a?token=1&x=2" });
    expect(email?.subject).toBe("Your download: Afro Kit");
    expect(email?.html).toContain('href="https://f.test/a?token=1&amp;x=2"');
    expect(downloadEmail(settings, { ...member, title: "Kit", url: "javascript:alert(1)" })).toBeNull();
  });

  it("notifies the owner about a new member only when a notice address is set", () => {
    const notice = ownerNotice(settings, { ...member, audience: "producer", country: "Nigeria" });
    expect(notice?.to).toBe("owner@example.com");
    expect(notice?.replyTo).toBe("ada@example.com");
    expect(notice?.text).toContain("Country: Nigeria");
    expect(ownerNotice({ ...settings, email_notify_address: "" }, member)).toBeNull();
  });

  it("ends member emails with the donation message and payment link, but not the owner notice", () => {
    const donating = { ...settings, donate_url: "https://paystack.shop/pay/monstar", donate_button: "Donate", donate_text: "Support <MonStar>" };
    const email = welcomeEmail(donating, member, "https://x.test");
    expect(email?.html).toContain('href="https://www.monstar.com.ng/donate"');
    expect(email?.html).not.toContain("paystack");
    expect(email?.html).toContain("Support &lt;MonStar&gt;");
    expect(email?.text).toContain("Donate: https://www.monstar.com.ng/donate");
    expect(ownerNotice(donating, member)?.html).not.toContain("paystack");
    expect(welcomeEmail({ ...donating, donate_url: "javascript:alert(1)" }, member, "https://x.test")?.html).not.toContain("javascript:");
    expect(welcomeEmail(settings, member, "https://x.test")?.html).not.toContain("border-top");
  });
});
