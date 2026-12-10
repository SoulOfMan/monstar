import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DOWNLOAD_BUCKET, MIX_BUCKET, MUSIC_BUCKET, MUSIC_FOLDER, isPreviewName, musicAttachSchema, musicUploadSchema, THUMBNAIL_BUCKET, PREVIEW_BUCKET, canHavePreview, previewUploadSchema, attachSchema, thumbnailUploadSchema, canPublishDownload, canPublishMix, mixAttachSchema, mixEditSchema, mixUploadSchema, downloadEditSchema, entrySchema, fileNameFromPath,
  idSchema, moveSchema, ownsStoragePath, publishSchema, settingsSchema, storagePathFor, uploadSchema,
} from "./admin-schema";

import { groupPins } from "./fan-location";
import { spotifyArtistId, spotifyArtistUrl, spotifyReleaseUrl } from "./spotify";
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
    const [resources, files, events, entries, signups, settings, pins, mixes] = await Promise.all([
      db.from("download_resources").select("id, category, title, detail, description, thumbnail_path, preview_path, published").order("created_at", { ascending: false }),
      db.from("download_files").select("resource_id, storage_path"),
      db.from("download_events").select("resource_id").order("created_at", { ascending: false }).limit(1000),
      db.from("content_entries").select("id, kind, section, label, title, body, steps, link, image_url, published").order("position").order("created_at"),
      db.from("community_signups").select("id, name, email, audience, phone, country, social, captcha_score, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(500),
      db.from("site_settings").select("key, value"),
      db.from("fan_pins").select("city, country, country_code, latitude, longitude").order("created_at", { ascending: false }).limit(1000),
      db.from("mix_comparisons").select("id, title, detail, before_path, after_path, published").order("position").order("created_at"),
    ]);
    // Name the list that failed, so a load problem can be traced instead of guessed at.
    const lists = { downloads: resources, "download files": files, "download history": events, content: entries, community: signups, "site text": settings, "fan map": pins, "before & after": mixes };
    const broken = Object.entries(lists).filter(([, result]) => result.error);
    if (broken.length > 0) {
      for (const [name, result] of broken) console.error(`[admin] could not read ${name}:`, result.error?.message);
      throw new Error(`Could not read: ${broken.map(([name]) => name).join(", ")}.`);
    }
    if (!resources.data || !files.data || !events.data || !entries.data || !signups.data || !settings.data || !pins.data || !mixes.data) throw new Error("Could not read the admin lists.");
    const fileByResource = new Map(files.data.map((file) => [file.resource_id, fileNameFromPath(file.storage_path)]));
    const counts = new Map<string, number>();
    for (const event of events.data) counts.set(event.resource_id, (counts.get(event.resource_id) ?? 0) + 1);
    return {
      allowed: true as const,
      email,
      downloads: resources.data.map(({ thumbnail_path, preview_path, ...resource }) => ({
        ...resource,
        previewName: preview_path ? fileNameFromPath(preview_path) : null,
        thumbnailUrl: thumbnail_path ? db.storage.from(THUMBNAIL_BUCKET).getPublicUrl(thumbnail_path).data.publicUrl : null,
        fileName: fileByResource.get(resource.id) ?? null,
        downloadCount: counts.get(resource.id) ?? 0,
      })),
      entries: entries.data,
      mixes: mixes.data.map((mix) => ({
        id: mix.id, title: mix.title, detail: mix.detail, published: mix.published,
        beforeName: mix.before_path ? fileNameFromPath(mix.before_path) : null,
        afterName: mix.after_path ? fileNameFromPath(mix.after_path) : null,
      })),
      pins: groupPins(pins.data),
      settings: Object.fromEntries(settings.data.map((row) => [row.key, row.value])) as Record<string, string>,
      signups: signups.data,
      signupTotal: signups.count ?? signups.data.length,
      // Uploads, download links, fan pins and saved spam scores need the private key, which only the host can supply.
      privateKeyMissing: !process.env["SUPABASE_SERVICE_ROLE_KEY"],
      emailKeyMissing: !process.env["RESEND_API_KEY"],
    };
  });

export const saveDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(downloadEditSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const values = { category: data.category, title: data.title, detail: data.detail, description: data.description };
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
    const [{ data: file }, { data: resource }] = await Promise.all([
      context.supabase.from("download_files").select("storage_path").eq("resource_id", data.id).maybeSingle(),
      context.supabase.from("download_resources").select("thumbnail_path, preview_path").eq("id", data.id).maybeSingle(),
    ]);
    const { error } = await context.supabase.from("download_resources").delete().eq("id", data.id);
    if (error) return failed("Could not delete this download.");
    if (file || resource?.thumbnail_path || resource?.preview_path) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      if (file) await supabaseAdmin.storage.from(DOWNLOAD_BUCKET).remove([file.storage_path]);
      if (resource?.thumbnail_path) await supabaseAdmin.storage.from(THUMBNAIL_BUCKET).remove([resource.thumbnail_path]);
      if (resource?.preview_path) await supabaseAdmin.storage.from(PREVIEW_BUCKET).remove([resource.preview_path]);
    }
    return { ok: true as const };
  });

// A short audio clip visitors can play before downloading; beats, packs and samples only.
export const preparePreviewUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(previewUploadSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: resource } = await context.supabase.from("download_resources").select("id, category").eq("id", data.id).maybeSingle();
    if (!resource) return failed("This download no longer exists.");
    if (!canHavePreview(resource.category)) return failed("Only beats, packs and samples can have a preview.");
    // The admin role was verified above, and the link only allows writing this one path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePathFor(resource.id, data.fileName, Date.now());
    const { data: signed, error } = await supabaseAdmin.storage.from(PREVIEW_BUCKET).createSignedUploadUrl(path);
    if (error || !signed) return failed("Could not start the preview upload.");
    return { ok: true as const, path: signed.path, token: signed.token };
  });

export const attachPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(attachSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (!ownsStoragePath(data.id, data.path)) return failed("That preview does not belong to this download.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(PREVIEW_BUCKET);
    const name = data.path.split("/")[1] ?? "";
    const { data: found } = await bucket.list(data.id, { search: name });
    if (!found?.some((object) => object.name === name)) return failed("The preview upload did not finish. Please try again.");
    const { data: previous } = await context.supabase.from("download_resources").select("preview_path, category").eq("id", data.id).maybeSingle();
    if (!previous) return failed("This download no longer exists.");
    if (!canHavePreview(previous.category)) return failed("Only beats, packs and samples can have a preview.");
    const { error } = await context.supabase.from("download_resources").update({ preview_path: data.path }).eq("id", data.id);
    if (error) return failed("Could not attach the preview.");
    if (previous.preview_path && previous.preview_path !== data.path) await bucket.remove([previous.preview_path]);
    return { ok: true as const };
  });

export const removePreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: previous } = await context.supabase.from("download_resources").select("preview_path").eq("id", data.id).maybeSingle();
    if (!previous?.preview_path) return { ok: true as const };
    const { error } = await context.supabase.from("download_resources").update({ preview_path: null }).eq("id", data.id);
    if (error) return failed("Could not remove the preview.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.storage.from(PREVIEW_BUCKET).remove([previous.preview_path]);
    return { ok: true as const };
  });

// A download's picture, shown on its list row and details page.
export const prepareThumbnailUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(thumbnailUploadSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: resource } = await context.supabase.from("download_resources").select("id").eq("id", data.id).maybeSingle();
    if (!resource) return failed("This download no longer exists.");
    // The admin role was verified above, and the link only allows writing this one path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePathFor(resource.id, data.fileName, Date.now());
    const { data: signed, error } = await supabaseAdmin.storage.from(THUMBNAIL_BUCKET).createSignedUploadUrl(path);
    if (error || !signed) return failed("Could not start the picture upload.");
    return { ok: true as const, path: signed.path, token: signed.token };
  });

export const attachThumbnail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(attachSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (!ownsStoragePath(data.id, data.path)) return failed("That picture does not belong to this download.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(THUMBNAIL_BUCKET);
    const name = data.path.split("/")[1] ?? "";
    const { data: found } = await bucket.list(data.id, { search: name });
    if (!found?.some((object) => object.name === name)) return failed("The picture upload did not finish. Please try again.");
    const { data: previous } = await context.supabase.from("download_resources").select("thumbnail_path").eq("id", data.id).maybeSingle();
    if (!previous) return failed("This download no longer exists.");
    const { error } = await context.supabase.from("download_resources").update({ thumbnail_path: data.path }).eq("id", data.id);
    if (error) return failed("Could not attach the picture.");
    if (previous.thumbnail_path && previous.thumbnail_path !== data.path) await bucket.remove([previous.thumbnail_path]);
    return { ok: true as const };
  });

export const removeThumbnail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: previous } = await context.supabase.from("download_resources").select("thumbnail_path").eq("id", data.id).maybeSingle();
    if (!previous?.thumbnail_path) return { ok: true as const };
    const { error } = await context.supabase.from("download_resources").update({ thumbnail_path: null }).eq("id", data.id);
    if (error) return failed("Could not remove the picture.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.storage.from(THUMBNAIL_BUCKET).remove([previous.thumbnail_path]);
    return { ok: true as const };
  });

export const saveEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(entrySchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const kind = data.kind;
    // A credit's photo and a release's cover come from Spotify, fetched here so the browser can never set them.
    const artistId = kind === "credit" ? spotifyArtistId(data.link) : null;
    const spotifyLink = artistId ? spotifyArtistUrl(artistId) : kind === "release" ? spotifyReleaseUrl(data.link) : null;
    let spotify: { link: string | null; image_url?: string | null } = { link: null, image_url: null };
    if (spotifyLink) {
      spotify = { link: spotifyLink };
      const { data: before } = data.id
        ? await context.supabase.from("content_entries").select("link, image_url").eq("id", data.id).maybeSingle()
        : { data: null };
      if (before?.link !== spotifyLink || !before.image_url) {
        const { fetchSpotifyCard } = await import("./spotify.server");
        const card = await fetchSpotifyCard(spotifyLink);
        if (!card) return failed("Could not get the picture from Spotify. Check the link opens on Spotify, then try again.");
        spotify.image_url = card.image;
      }
    }
    const values = {
      kind,
      section: kind === "tip" ? data.section : null,
      label: kind === "tutorial" || kind === "testimonial" || kind === "social" || kind === "technique" || kind === "release" ? data.label || null : null,
      title: data.title,
      body: kind === "tutorial" || kind === "credit" || kind === "social" || kind === "release" ? "" : data.body,
      steps: kind === "tutorial" || kind === "technique" ? data.steps : [],
      link: (kind === "tutorial" || kind === "explore" || kind === "social") && data.link ? data.link : null,
      published: data.published,
      ...(kind === "credit" || kind === "release" ? spotify : {}),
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

/** Looks up a pasted Spotify link so the admin sees the name and picture before saving. */
export const lookupSpotifyArtist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ link: z.string().trim().max(500), kind: z.enum(["credit", "release"]).default("credit") }))
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const artistId = data.kind === "credit" ? spotifyArtistId(data.link) : null;
    const url = artistId ? spotifyArtistUrl(artistId) : data.kind === "release" ? spotifyReleaseUrl(data.link) : null;
    if (!url) return failed(data.kind === "credit" ? "That is not a Spotify artist page link." : "That is not a Spotify song or album link.");
    const { fetchSpotifyCard } = await import("./spotify.server");
    const card = await fetchSpotifyCard(url);
    if (!card) return failed("Spotify did not return a picture for that link.");
    return { ok: true as const, name: card.name, image: card.image };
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

// Before/after tracks for the Mixing & Mastering page.
export const saveMix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(mixEditSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const db = context.supabase;
    const values = { title: data.title, detail: data.detail };
    if (data.id) {
      const { data: row, error } = await db.from("mix_comparisons").update(values).eq("id", data.id).select("id").maybeSingle();
      if (error || !row) return failed("Could not save this track.");
      return { ok: true as const, id: row.id };
    }
    const { data: last } = await db.from("mix_comparisons").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
    const { data: row, error } = await db.from("mix_comparisons").insert({ ...values, position: (last?.position ?? -1) + 1 }).select("id").maybeSingle();
    if (error || !row) return failed("Could not add this track.");
    return { ok: true as const, id: row.id };
  });

export const setMixPublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(publishSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (data.published) {
      const { data: mix } = await context.supabase.from("mix_comparisons").select("before_path, after_path").eq("id", data.id).maybeSingle();
      if (!canPublishMix(Boolean(mix?.before_path), Boolean(mix?.after_path))) return failed("Upload both the before and the after file before showing this track on the site.");
    }
    const { error } = await context.supabase.from("mix_comparisons").update({ published: data.published }).eq("id", data.id);
    if (error) return failed("Could not update this track.");
    return { ok: true as const };
  });

export const prepareMixUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(mixUploadSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: mix } = await context.supabase.from("mix_comparisons").select("id").eq("id", data.id).maybeSingle();
    if (!mix) return failed("This track no longer exists.");
    // The admin role was verified above, and the link only allows writing this one path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePathFor(mix.id, `${data.slot}-${data.fileName}`, Date.now());
    const { data: signed, error } = await supabaseAdmin.storage.from(MIX_BUCKET).createSignedUploadUrl(path);
    if (error || !signed) return failed("Could not start the upload.");
    return { ok: true as const, path: signed.path, token: signed.token };
  });

export const attachMixFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(mixAttachSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (!ownsStoragePath(data.id, data.path)) return failed("That file does not belong to this track.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(MIX_BUCKET);
    const name = data.path.split("/")[1] ?? "";
    const { data: found } = await bucket.list(data.id, { search: name });
    if (!found?.some((object) => object.name === name)) return failed("The upload did not finish. Please try again.");
    const { data: previous } = await context.supabase.from("mix_comparisons").select("before_path, after_path").eq("id", data.id).maybeSingle();
    if (!previous) return failed("This track no longer exists.");
    const { error } = await context.supabase.from("mix_comparisons")
      .update(data.slot === "before" ? { before_path: data.path } : { after_path: data.path }).eq("id", data.id);
    if (error) return failed("Could not attach the file.");
    const old = data.slot === "before" ? previous.before_path : previous.after_path;
    if (old && old !== data.path) await bucket.remove([old]);
    return { ok: true as const };
  });

export const moveMix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(moveSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const db = context.supabase;
    const { data: all, error } = await db.from("mix_comparisons").select("id, position").order("position").order("created_at");
    if (error) return failed("Could not reorder.");
    const from = all.findIndex((row) => row.id === data.id);
    const to = data.direction === "up" ? from - 1 : from + 1;
    const moved = all[from];
    const other = all[to];
    if (!moved || !other) return { ok: true as const };
    all[from] = other;
    all[to] = moved;
    const results = await Promise.all(all.flatMap((row, index) => (row.position === index ? [] : [db.from("mix_comparisons").update({ position: index }).eq("id", row.id)])));
    if (results.some((result) => result.error)) return failed("Could not reorder.");
    return { ok: true as const };
  });

export const deleteMix = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: mix } = await context.supabase.from("mix_comparisons").select("before_path, after_path").eq("id", data.id).maybeSingle();
    const { error } = await context.supabase.from("mix_comparisons").delete().eq("id", data.id);
    if (error) return failed("Could not delete this track.");
    const paths = [mix?.before_path, mix?.after_path].flatMap((path) => (path ? [path] : []));
    if (paths.length > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from(MIX_BUCKET).remove(paths);
    }
    return { ok: true as const };
  });

// The home page's background track: one file, kept in the hero_music_path setting, which only these functions write.
export const prepareMusicUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(musicUploadSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    // The admin role was verified above, and the link only allows writing this one path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePathFor(MUSIC_FOLDER, data.fileName, Date.now());
    const { data: signed, error } = await supabaseAdmin.storage.from(MUSIC_BUCKET).createSignedUploadUrl(path);
    if (error || !signed) return failed("Could not start the music upload.");
    return { ok: true as const, path: signed.path, token: signed.token };
  });

export const attachMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(musicAttachSchema)
  .handler(async ({ data, context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    if (!ownsStoragePath(MUSIC_FOLDER, data.path) || !isPreviewName(data.path)) return failed("That file is not a home page track.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bucket = supabaseAdmin.storage.from(MUSIC_BUCKET);
    const name = data.path.split("/")[1] ?? "";
    const { data: found } = await bucket.list(MUSIC_FOLDER, { search: name });
    if (!found?.some((object) => object.name === name)) return failed("The music upload did not finish. Please try again.");
    const { data: previous } = await context.supabase.from("site_settings").select("value").eq("key", "hero_music_path").maybeSingle();
    const { error } = await context.supabase.from("site_settings").upsert({ key: "hero_music_path", value: data.path });
    if (error) return failed("Could not save the music.");
    if (previous?.value && previous.value !== data.path && ownsStoragePath(MUSIC_FOLDER, previous.value)) await bucket.remove([previous.value]);
    return { ok: true as const };
  });

export const removeMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdmin } = await import("./admin.server");
    if (!(await isAdmin(context.supabase, context.userId))) return denied;
    const { data: previous } = await context.supabase.from("site_settings").select("value").eq("key", "hero_music_path").maybeSingle();
    if (!previous?.value) return { ok: true as const };
    const { error } = await context.supabase.from("site_settings").upsert({ key: "hero_music_path", value: "" });
    if (error) return failed("Could not remove the music.");
    if (ownsStoragePath(MUSIC_FOLDER, previous.value)) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from(MUSIC_BUCKET).remove([previous.value]);
    }
    return { ok: true as const };
  });
