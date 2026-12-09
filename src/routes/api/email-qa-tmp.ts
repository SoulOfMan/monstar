import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/email-qa-tmp")({
  server: { handlers: { GET: async () => {
    const { emailRoute, sender, notifyAddress } = await import("@/lib/email");
    const { publicDatabase } = await import("@/lib/database.server");
    const { data, error } = await publicDatabase().from("site_settings").select("key, value").like("key", "email\\_%");
    const settings = Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
    return Response.json({ hasResend: !!process.env["RESEND_API_KEY"], hasLovable: !!process.env["LOVABLE_API_KEY"], route: emailRoute(process.env)?.url ?? null, rows: data?.length ?? 0, error: error?.message ?? null, sender: !!sender(settings), notify: !!notifyAddress(settings) });
  } } },
});
