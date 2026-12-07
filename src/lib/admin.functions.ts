import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DOWNLOAD_BUCKET, attachSchema, canPublishDownload, downloadEditSchema, entrySchema, fileNameFromPath,
  idSchema, ownsStoragePath, publishSchema, storagePathFor, uploadSchema,
} from "./admin-schema";

const denied = { ok: false as const, message: "This account does not have admin access." };
const failed = (message: string) => ({ ok: false as const, message });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdmin } = await import("./admin.server");
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    if (!(await isAdmin(context.supabase, context.userId))) return { allowed: false as const, email };
    const db = context.supabase;
    const [resources, files, events, entries, signups] = await Promise.all([
      db.from("download_resources").select("id, category, title, detail, published").order("created_at", { ascending: false }),
      db.from("download_files").select("resource_id, storage_path"),
      db.from("download_events").select("resource_id").order("created_at", { ascending: false }).limit(1000),
      db.from("content_entries").select("id, kind, section, label, title, body, steps, link, published").order("position").order("created_at"),
      db.from("community_signups").select("id, name, email, audience, phone, country, social, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(500),
    ]);
    if (resources.error || files.error || events.error || entries.error || signups.error) throw new Error("Unable to load the admin area.");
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
    const values = {
      kind: data.kind,
      section: data.kind === "tip" ? data.section : null,
      label: data.kind === "tutorial" ? data.label || null : null,
      title: data.title,
      body: data.body,
      steps: data.kind === "tutorial" ? data.steps : [],
      link: data.kind === "tutorial" && data.link ? data.link : null,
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
