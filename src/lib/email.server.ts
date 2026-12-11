import { getRequest } from "@tanstack/react-start/server";
import { downloadCodeEmail, codeEmail, downloadEmail, emailRoute, ownerNotice, welcomeEmail, type EmailMessage, type EmailSettings } from "./email";

export async function emailSettings(): Promise<EmailSettings> {
  const { publicDatabase } = await import("./database.server");
  const { data, error } = await publicDatabase().from("site_settings").select("key, value").or("key.like.email\\_%,key.like.donate\\_%");
  if (error) throw new Error(error.message);
  return Object.fromEntries(data.map((row) => [row.key, row.value]));
}

// The address the visitor is on, for links back to the site; empty when the host does not expose it.
function siteUrl() {
  try {
    const request = getRequest();
    const url = new URL(request.url);
    const host = request.headers.get("x-forwarded-host") ?? url.host;
    const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
    return /^[a-z0-9.-]+(:\d+)?$/i.test(host) && host !== "" ? `${proto === "http" ? "http" : "https"}://${host}` : "";
  } catch {
    return "";
  }
}

async function deliver(email: EmailMessage) {
  const route = emailRoute(process.env);
  if (!route) return { ok: false, status: 0, detail: "no email key" };
  const response = await fetch(route.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...route.headers },
    body: JSON.stringify({ from: email.from, to: [email.to], subject: email.subject, html: email.html, text: email.text, ...(email.replyTo ? { reply_to: email.replyTo } : {}) }),
  });
  const detail = response.ok ? "" : (await response.text()).slice(0, 300);
  if (!response.ok) console.error(`Email was not sent [${response.status}]: ${detail}`);
  return { ok: response.ok, status: response.status, detail };
}

async function send(email: EmailMessage | null) {
  return email ? (await deliver(email)).ok : false;
}

// Emails never fail the form that triggers them: the sign-up or download has already happened.
async function quietly(work: (settings: EmailSettings) => Promise<unknown>) {
  try {
    if (!emailRoute(process.env)) return;
    await work(await emailSettings());
  } catch (error) {
    console.error("Email was not sent:", error);
  }
}

export function sendJoinEmails(member: { name: string; email: string; audience?: string | null; country?: string | null }) {
  return quietly(async (settings) => {
    // Each email stands alone: one failing never stops the other.
    const results = await Promise.allSettled([
      send(welcomeEmail(settings, member, siteUrl())),
      send(ownerNotice(settings, member)),
    ]);
    for (const result of results) if (result.status === "rejected") console.error("Email was not sent:", result.reason);
  });
}

export function sendDownloadEmail(request: { name: string; email: string; title: string; url: string }) {
  return quietly((settings) => send(downloadEmail(settings, request)));
}

/** The code that confirms a sign-up. Unlike the other emails its outcome matters: without it nobody can join. */
export async function sendCodeEmail(member: { name: string; email: string }, code: string) {
  try {
    return await send(codeEmail(await emailSettings(), member, code));
  } catch (error) {
    console.error("Email was not sent:", error);
    return false;
  }
}

/** Admin site check: sends the real code email to the admin's own address and reports exactly what the email service said. */
export async function sendTestCodeEmail(to: string) {
  try {
    if (!emailRoute(process.env)) return { ok: false, text: "RESEND_API_KEY is missing on this copy of the site, so no email can be sent." };
    const email = codeEmail(await emailSettings(), { name: "MonStar", email: to }, "123456");
    if (!email) return { ok: false, text: "The sending address under Site text → Emails is empty or not a valid email address." };
    const result = await deliver(email);
    return result.ok
      ? { ok: true, text: `A test code email was accepted for ${to}. If it is not in the inbox within a minute, look in Spam or Promotions.` }
      : { ok: false, text: `The email service refused the message (${result.status}): ${result.detail || "no reason given"}` };
  } catch (error) {
    return { ok: false, text: `The email could not be sent: ${error instanceof Error ? error.message : "unknown error"}` };
  }
}

export async function sendDownloadCodeEmail(member: { name: string; email: string; title: string }, code: string) {
  try { return await send(downloadCodeEmail(await emailSettings(), member, code)); }
  catch { console.error('Download code email could not be sent.'); return false; }
}
