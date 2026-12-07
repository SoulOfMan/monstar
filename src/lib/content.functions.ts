import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { entryKinds } from "./admin-schema";

export const listEntries = createServerFn({ method: "GET" })
  .inputValidator(z.object({ kind: z.enum(entryKinds) }))
  .handler(async ({ data }) => {
    const { publicDatabase } = await import("./database.server");
    const { data: rows, error } = await publicDatabase()
      .from("content_entries")
      .select("id, section, label, title, body, steps, link")
      .eq("kind", data.kind)
      .eq("published", true)
      .order("position")
      .order("created_at");
    if (error) throw new Error("This page is temporarily unavailable. Please try again.");
    return rows ?? [];
  });

// Everything the shared layout and the home page need, in one request: site text plus the short lists.
export const getSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { publicDatabase } = await import("./database.server");
  const db = publicDatabase();
  const [settings, entries] = await Promise.all([
    db.from("site_settings").select("key, value"),
    db.from("content_entries").select("id, kind, label, title, body, link")
      .in("kind", ["testimonial", "explore", "credit", "social"]).eq("published", true).order("position").order("created_at"),
  ]);
  if (settings.error || entries.error) throw new Error("The site is temporarily unavailable. Please try again.");
  const of = (kind: string) => entries.data.filter((entry) => entry.kind === kind).map(({ kind: _kind, ...entry }) => entry);
  return {
    settings: Object.fromEntries(settings.data.map((row) => [row.key, row.value])) as Record<string, string>,
    testimonials: of("testimonial"),
    explore: of("explore"),
    credits: of("credit").map((entry) => entry.title),
    socials: of("social"),
  };
});
