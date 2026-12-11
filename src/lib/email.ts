// Rules for the emails the site sends. Pure functions: wording comes from site_settings, values from the form.
type Env = Record<string, string | undefined>;
export type EmailSettings = Record<string, string | undefined>;
export type EmailMessage = { from: string; to: string; subject: string; html: string; text: string; replyTo?: string };

const GATEWAY = "https://connector-gateway.lovable.dev/resend";
const DIRECT = "https://api.resend.com";

/** Where and how to reach the email service on this host, or null when it has no email key (emails are then skipped). */
export function emailRoute(env: Env) {
  const key = env["RESEND_API_KEY"];
  if (!key) return null;
  const lovable = env["LOVABLE_API_KEY"];
  // On Lovable the key is a connection key that only works through the gateway; other hosts hold the service's own key.
  return lovable
    ? { url: `${GATEWAY}/emails`, headers: { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key } }
    : { url: `${DIRECT}/emails`, headers: { Authorization: `Bearer ${key}` } };
}

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Puts form values into the owner's wording: {name} and {title} are the only placeholders. */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
const isAddress = (value: string) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value);

/** The sender line, or null when the owner has not set a valid sending address. */
export function sender(settings: EmailSettings) {
  const address = (settings["email_from_address"] ?? "").trim();
  if (!isAddress(address)) return null;
  const name = oneLine(settings["email_from_name"] ?? "").replace(/["<>]/g, "");
  return name ? `"${name}" <${address}>` : address;
}

/** The address that gets a notice for each new member; null switches the notices off. */
export function notifyAddress(settings: EmailSettings) {
  const address = (settings["email_notify_address"] ?? "").trim();
  return isAddress(address) ? address : null;
}

/** Where every email sends people who want to donate; that page holds the payment link. */
export const DONATE_PAGE = "https://www.monstar.com.ng/donate";

type Donate = { text: string; button: string; url: string };
type Layout = { brand: string; heading: string; body: string; button?: string; url?: string; note?: string; donate?: Donate };

/** The owner's donation message and a link to the Donate page, shown in every member email; null when no payment link is set. */
export function donateFooter(settings: EmailSettings): Donate | null {
  const url = (settings["donate_url"] ?? "").trim();
  if (!/^https:\/\//i.test(url)) return null;
  const button = oneLine(settings["donate_button"] ?? "");
  if (!button) return null;
  return { url: DONATE_PAGE, button, text: (settings["donate_text"] ?? "").trim() };
}

function layout({ brand, heading, body, button, url, note, donate }: Layout) {
  const paragraphs = body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean)
    .map((part) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#333333">${escapeHtml(part).replace(/\n/g, "<br>")}</p>`).join("");
  const action = button && url
    ? `<p style="margin:28px 0"><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#111111;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">${escapeHtml(button)}</a></p>`
    : "";
  const small = note ? `<p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#777777">${escapeHtml(note)}</p>` : "";
  const support = donate
    ? `<div style="margin:32px 0 0;padding-top:20px;border-top:1px solid #e5e5e5">`
      + (donate.text ? `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#555555">${escapeHtml(donate.text)}</p>` : "")
      + `<a href="${escapeHtml(donate.url)}" style="font-size:14px;font-weight:bold;color:#111111;text-decoration:underline">${escapeHtml(donate.button)}</a></div>`
    : "";
  return `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif">`
    + `<div style="max-width:560px;margin:0 auto;padding:32px 24px">`
    + `<p style="margin:0 0 28px;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#777777">${escapeHtml(brand)}</p>`
    + `<h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;color:#111111">${escapeHtml(heading)}</h1>`
    + paragraphs + action + small + support + `</div></body></html>`;
}

function plain({ heading, body, button, url, note, donate }: Layout) {
  return [heading, body, button && url ? `${button}: ${url}` : "", note ?? "", donate ? [donate.text, `${donate.button}: ${donate.url}`].filter(Boolean).join("\n") : ""].filter(Boolean).join("\n\n");
}

function message(settings: EmailSettings, to: string, subject: string, parts: Omit<Layout, "brand" | "donate">, { support = true } = {}): EmailMessage | null {
  const from = sender(settings);
  if (!from || !isAddress(to)) return null;
  const donate = support ? donateFooter(settings) : null;
  const content: Layout = { brand: oneLine(settings["email_from_name"] ?? ""), ...parts, ...(donate ? { donate } : {}) };
  const replyTo = notifyAddress(settings);
  return { from, to, subject: oneLine(subject), html: layout(content), text: plain(content), ...(replyTo ? { replyTo } : {}) };
}

/** The code that confirms a sign-up. The code is always in the email, even if the owner's wording leaves {code} out. */
export function codeEmail(settings: EmailSettings, member: { name: string; email: string }, code: string) {
  const values = { name: member.name, code };
  const subject = fill(settings["email_code_subject"] ?? "", values) || `Your code: ${code}`;
  const text = fill(settings["email_code_text"] ?? "", values);
  return message(settings, member.email, subject, {
    heading: fill(settings["email_code_heading"] ?? "", values) || subject,
    body: text.includes(code) ? text : `${text}\n\n${code}`.trim(),
  });
}

/** A separate code authorizes only the selected download, never joining. */
export function downloadCodeEmail(settings: EmailSettings, member: { name: string; email: string; title: string }, code: string) {
  const values = { name: member.name, title: member.title, code };
  const subject = fill(settings["email_download_code_subject"] ?? "", values);
  const body = fill(settings["email_download_code_text"] ?? "", values);
  return message(settings, member.email, subject, {
    heading: fill(settings["email_download_code_heading"] ?? "", values) || subject,
    body: body.includes(code) ? body : `${body}\n\n${code}`.trim(),
  });
}

/** Welcome for a brand-new member. An empty subject switches it off. */
export function welcomeEmail(settings: EmailSettings, member: { name: string; email: string }, siteUrl: string) {
  const values = { name: member.name };
  const subject = fill(settings["email_welcome_subject"] ?? "", values);
  if (!subject.trim()) return null;
  const button = settings["email_welcome_button"] ?? "";
  return message(settings, member.email, subject, {
    heading: fill(settings["email_welcome_heading"] ?? "", values) || subject,
    body: fill(settings["email_welcome_text"] ?? "", values),
    ...(button && siteUrl ? { button, url: `${siteUrl}/downloads` } : {}),
  });
}

/** The download someone just asked for, with a link that outlives the one shown on the page. An empty subject switches it off. */
export function downloadEmail(settings: EmailSettings, request: { name: string; email: string; title: string; url: string }) {
  const values = { name: request.name, title: request.title };
  const subject = fill(settings["email_download_subject"] ?? "", values);
  if (!subject.trim() || !/^https:\/\//.test(request.url)) return null;
  const note = settings["email_download_note"] ?? "";
  return message(settings, request.email, subject, {
    heading: fill(settings["email_download_heading"] ?? "", values) || subject,
    body: fill(settings["email_download_text"] ?? "", values),
    button: settings["email_download_button"] || request.title, url: request.url,
    ...(note ? { note } : {}),
  });
}

/** Internal notice to the owner about a new member; skipped when no notice address is set. */
export function ownerNotice(settings: EmailSettings, member: { name: string; email: string; audience?: string | null; country?: string | null }) {
  const to = notifyAddress(settings);
  if (!to) return null;
  const lines = [`Name: ${member.name}`, `Email: ${member.email}`, member.audience ? `Role: ${member.audience}` : "", member.country ? `Country: ${member.country}` : ""].filter(Boolean);
  const built = message(settings, to, `New member: ${member.name}`, { heading: "Someone new joined the community", body: lines.join("\n") }, { support: false });
  return built ? { ...built, replyTo: member.email } : null;
}
