import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DOWNLOAD_BUCKET, attachSchema, canPublishDownload, downloadEditSchema, entrySchema, fileNameFromPath,
  idSchema, moveSchema, ownsStoragePath, publishSchema, settingsSchema, storagePathFor, uploadSchema,
} from "./admin-schema";

import { groupPins } from "./fan-location";
import { z } from "zod";

const denied = { ok: false as const, message: "This account does not have admin access." };
const failed = (message: string) => ({ ok: false as const, message });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdmin } = await import("./admin.server");
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    if (!(await isAdmin(context.supabase, context.userId))) return { allowed: false as const, email };
    const db = context.supabase;
    const [resources, files, events, entries, signups, settings, pins] = await Promise.all([
      db.from("download_resources").select("id, category, title, detail, published").order("created_at", { ascending: false }),
      db.from("download_files").select("resource_id, storage_path"),
      db.from("download_events").select("resource_id").order("created_at", { ascending: false }).limit(1000),
      db.from("content_entries").select("id, kind, section, label, title, body, steps, link, published").order("position").order("created_at"),
      db.from("community_signups").select("id, name, email, audience, phone, country, social, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(500),
      db.from("site_settings").select("key, value"),
      db.from("fan_pins").select("city, country, country_code, latitude, longitude").order("created_at", { ascending: false }).limit(1000),
    ]);
    if (resources.error || files.error || events.error || entries.error || signups.error || settings.error || pins.error) throw new Error("Unable to load the admin area.");
    const fileByResource = new Map(files.data.map((file) => [file.resource_id, fileNameFromPath(file.storage_path)]));
    const counts = new Map<string, number>();
    for (const event of events.data) counts.set(event.resource_id, (counts.get(event.resource_id) ?? 0) + 1);
    return {
      allowed: true as const,
      email,
      downloads: resources.data.map((resource) => ({
        ...resource,
        fileName: fileByResource.get(resource.id) ?? null,
        downloadCount: counts.get(resource.id) ?? 0,
      })),
      entries: entries.data,
      pins: groupPins(pins.data),
      settings: Object.fromEntries(settings.data.map((row) => [row.key, row.value])) as Record<string, string>,
      signups: signups.data,
      signupTotal: signups.count ?? signups.data.length,
    };
  });

export const saveDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(downloadEditSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const values = { category: data.category, title: data.title, detail: data.detail };
    const query = data.id
      ? context.supabase.from("download_resources").update(values).eq("id", data.id).select("id").maybeSingle()
      : context.supabase.from("download_resources").insert(values).select("id").maybeSingle();
    const { data: row, error } = await query;
    if (error || !row) return failed("Could not save this download.");
    return { ok: true as const, id: row.id };
  });

export const setDownloadPublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(publishSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (data.published) {
      const { data: file } = await context.supabase.from("download_files").select("resource_id").eq("resource_id", data.id).maybeSingle();
      if (!canPublishDownload(Boolean(file))) return failed("Upload a file before showing this download on the site.");
    }
    const { error } = await context.supabase.from("download_resources").update({ published: data.published }).eq("id", data.id);
    if (error) return failed("Could not update this download.");
    return { ok: true as const };
  });

export const prepareDownloadUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(uploadSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: resource } = await context.supabase.from("download_resources").select("id").eq("id", data.id).maybeSingle();
    if (!resource) return failed("This download no longer exists.");
    // Storage stays private: the admin role was verified above, and the link only allows writing this one path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePathFor(resource.id, data.fileName, Date.now());
    const { data: signed, error } = await supabaseAdmin.storage.from(DOWNLOAD_BUCKET).createSignedUploadUrl(path);
    if (error || !signed) return failed("Could not start the upload.");
    return { ok: true as const, path: signed.path, token: signed.token };
  });

export const attachDownloadFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(attachSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (!ownsStoragePath(data.id, data.path)) return failed("That file does not belong to this download.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(DOWNLOAD_BUCKET);
    const name = data.path.split("/")[1] ?? "";
    const { data: found } = await bucket.list(data.id, { search: name });
    if (!found?.some((object) => object.name === name)) return failed("The upload did not finish. Please try again.");
    const { data: previous } = await context.supabase.from("download_files").select("storage_path").eq("resource_id", data.id).maybeSingle();
    const { error } = await context.supabase.from("download_files").upsert({ resource_id: data.id, storage_path: data.path });
    if (error) return failed("Could not attach the file.");
    if (previous && previous.storage_path !== data.path) await bucket.remove([previous.storage_path]);
    return { ok: true as const };
  });

export const deleteDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: file } = await context.supabase.from("download_files").select("storage_path").eq("resource_id", data.id).maybeSingle();
    const { error } = await context.supabase.from("download_resources").delete().eq("id", data.id);
    if (error) return failed("Could not delete this download.");
    if (file) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from(DOWNLOAD_BUCKET).remove([file.storage_path]);
    }
    return { ok: true as const };
  });

export const saveEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(entrySchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const kind = data.kind;
    const values = {
      kind,
      section: kind === "tip" ? data.section : null,
      label: kind === "tutorial" || kind === "testimonial" || kind === "social" ? data.label || null : null,
      title: data.title,
      body: kind === "tutorial" || kind === "credit" || kind === "social" ? "" : data.body,
      steps: kind === "tutorial" ? data.steps : [],
      link: (kind === "tutorial" || kind === "explore" || kind === "social") && data.link ? data.link : null,
      published: data.published,
    };
    if (data.id) {
      const { error } = await context.supabase.from("content_entries").update(values).eq("id", data.id);
      if (error) return failed("Could not save your changes.");
      return { ok: true as const };
    }
    const { data: last } = await context.supabase.from("content_entries").select("position").eq("kind", data.kind)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await context.supabase.from("content_entries").insert({ ...values, position: (last?.position ?? -1) + 1 });
    if (error) return failed("Could not add this item.");
    return { ok: true as const };
  });

export const deleteEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { error } = await context.supabase.from("content_entries").delete().eq("id", data.id);
    if (error) return failed("Could not delete this item.");
    return { ok: true as const };
  });

export const moveEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(moveSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const db = context.supabase;
    const { data: entry } = await db.from("content_entries").select("id, kind, section").eq("id", data.id).maybeSingle();
    if (!entry) return failed("This item no longer exists.");
    const { data: all, error } = await db.from("content_entries").select("id, section, position").eq("kind", entry.kind).order("position").order("created_at");
    if (error) return failed("Could not reorder.");
    // Tips are ordered within their own topic.
    const siblings = all.filter((row) => row.section === entry.section);
    const from = siblings.findIndex((row) => row.id === entry.id);
    const to = data.direction === "up" ? from - 1 : from + 1;
    const moved = siblings[from];
    const other = siblings[to];
    if (!moved || !other) return { ok: true as const };
    siblings[from] = other;
    siblings[to] = moved;
    const updates = siblings.flatMap((row, index) => (row.position === index ? [] : [db.from("content_entries").update({ position: index }).eq("id", row.id)]));
    const results = await Promise.all(updates);
    if (results.some((result) => result.error)) return failed("Could not reorder.");
    return { ok: true as const };
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(settingsSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const rows = Object.entries(data.values).map(([key, value]) => ({ key, value }));
    if (rows.length === 0) return { ok: true as const };
    const { error } = await context.supabase.from("site_settings").upsert(rows);
    if (error) return failed("Could not save the site text.");
    return { ok: true as const };
  });

export const deleteFanPins = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }))
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { error } = await context.supabase.from("fan_pins").delete().eq("latitude", data.latitude).eq("longitude", data.longitude);
    if (error) return failed("Could not remove this pin.");
    return { ok: true as const };
  });
