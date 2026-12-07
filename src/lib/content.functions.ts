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
