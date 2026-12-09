import { getRequest } from "@tanstack/react-start/server";
import { downloadEmail, emailRoute, ownerNotice, welcomeEmail, type EmailMessage, type EmailSettings } from "./email";

async function emailSettings(): Promise<EmailSettings> {
  const { publicDatabase } = await import("./database.server");
  const { data, error } = await publicDatabase().from("site_settings").select("key, value").like("key", "email\\_%");
  if (error) throw new Error(error.message);
  return Object.fromEntries(data.map((row) => [row.key, row.value]));
}

async function send(email: EmailMessage | null) {
  const route = emailRoute(process.env);
  if (!email || !route) return;
  const response = await fetch(route.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...route.headers },
    body: JSON.stringify({ from: email.from, to: [email.to], subject: email.subject, html: email.html, text: email.text, ...(email.replyTo ? { reply_to: email.replyTo } : {}) }),
  });
  if (!response.ok) console.error(`Email was not sent [${response.status}]: ${await response.text()}`);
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
  return quietly((settings) => Promise.all([
    send(welcomeEmail(settings, member, new URL(getRequest().url).origin)),
    send(ownerNotice(settings, member)),
  ]));
}

export function sendDownloadEmail(request: { name: string; email: string; title: string; url: string }) {
  return quietly((settings) => send(downloadEmail(settings, request)));
}
