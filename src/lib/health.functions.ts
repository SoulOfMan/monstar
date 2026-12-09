import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const denied = { ok: false as const, message: "This account does not have admin access." };

/** Admin only: checks the keys and services joining depends on, on the copy of the site being used. */
export const runSiteCheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ captchaToken: z.string().max(4000).default("") }))
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { siteCheck } = await import("./health.server");
    return { ok: true as const, items: await siteCheck(data.captchaToken) };
  });

/** Admin only: emails the code message to the signed-in admin's own address, never to an address from the browser. */
export const sendTestCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    if (!email) return { ok: false as const, message: "Your account has no email address to send to." };
    const { sendTestCodeEmail } = await import("./email.server");
    const result = await sendTestCodeEmail(email);
    return result.ok ? { ok: true as const, message: result.text } : { ok: false as const, message: result.text };
  });
