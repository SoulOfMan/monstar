import { getRequest } from "@tanstack/react-start/server";
import { codeEmail, downloadEmail, emailRoute, ownerNotice, welcomeEmail, type EmailMessage, type EmailSettings } from "./email";

async function emailSettings(): Promise<EmailSettings> {
  const { publicDatabase } = await import("./database.server");
  const { data, error } = await publicDatabase().from("site_settings").select("key, value").like("key", "email\\_%");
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

async function send(email: EmailMessage | null) {
  const route = emailRoute(process.env);
  if (!email || !route) return false;
  const response = await fetch(route.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...route.headers },
    body: JSON.stringify({ from: email.from, to: [email.to], subject: email.subject, html: email.html, text: email.text, ...(email.replyTo ? { reply_to: email.replyTo } : {}) }),
  });
  if (!response.ok) console.error(`Email was not sent [${response.status}]: ${await response.text()}`);
  return response.ok;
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
