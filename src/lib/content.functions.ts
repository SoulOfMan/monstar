import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { MIX_BUCKET, MUSIC_BUCKET, entryKinds, heroMusicPath } from "./admin-schema";
import { groupPins, type FanPin } from "./fan-location";
import { launchState } from "./launch";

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
  const { captchaKeys } = await import("./captcha.server");
  const db = publicDatabase();
  const [settings, entries] = await Promise.all([
    db.from("site_settings").select("key, value"),
    db.from("content_entries").select("id, kind, label, title, body, link, image_url")
      .in("kind", ["testimonial", "explore", "credit", "social", "release"]).eq("published", true).order("position").order("created_at"),
  ]);
  if (settings.error || entries.error) throw new Error("The site is temporarily unavailable. Please try again.");
  const of = (kind: string) => entries.data.filter((entry) => entry.kind === kind).map(({ kind: _kind, ...entry }) => entry);
  const values = Object.fromEntries(settings.data.map((row) => [row.key, row.value])) as Record<string, string>;
  const music = heroMusicPath(values);
  return {
    settings: values,
    // The home page's background track; empty while it is switched off or not uploaded.
    heroMusicUrl: music ? db.storage.from(MUSIC_BUCKET).getPublicUrl(music).data.publicUrl : "",
    // Whether the coming soon page is up, so shared parts (menu, footer) can hide links to locked pages.
    launch: launchState(values, Date.now()),
    testimonials: of("testimonial"),
    explore: of("explore"),
    credits: of("credit").map((entry) => ({ name: entry.title, link: entry.link, image: entry.image_url })),
    releases: of("release").map((entry) => ({ id: entry.id, title: entry.title, label: entry.label, link: entry.link, image: entry.image_url })),
    socials: of("social"),
    // Public half of the reCAPTCHA keys; empty until both keys are set, which keeps the check off.
    captchaSiteKey: captchaKeys()?.siteKey ?? "",
  };
});

// Asked before every page opens, so a locked site sends visitors to the countdown.
export const getLaunchState = createServerFn({ method: "GET" }).handler(async () => {
  const { readLaunch } = await import("./launch.server");
  return readLaunch();
});

export const listFanPins = createServerFn({ method: "GET" }).handler(async () => {
  const { publicDatabase } = await import("./database.server");
  const db = publicDatabase();
  const pins: FanPin[] = [];
  // Read in pages: one request returns at most 1000 rows.
  for (let page = 0; page < 20; page += 1) {
    const { data, error } = await db.from("fan_pins").select("city, country, country_code, latitude, longitude")
      .order("created_at").range(page * 1000, page * 1000 + 999);
    if (error) throw new Error("The fan map is temporarily unavailable. Please try again.");
    pins.push(...data);
    if (data.length < 1000) break;
  }
  return { groups: groupPins(pins), fans: pins.length, countries: new Set(pins.map((pin) => pin.country_code)).size };
});

// Before/after tracks, with the public addresses of both versions.
export const listMixes = createServerFn({ method: "GET" }).handler(async () => {
  const { publicDatabase } = await import("./database.server");
  const db = publicDatabase();
  const { data, error } = await db.from("mix_comparisons").select("id, title, detail, before_path, after_path")
    .eq("published", true).order("position").order("created_at");
  if (error) throw new Error("This page is temporarily unavailable. Please try again.");
  const bucket = db.storage.from(MIX_BUCKET);
  return data.flatMap((mix) => (mix.before_path && mix.after_path ? [{
    id: mix.id, title: mix.title, detail: mix.detail,
    beforeUrl: bucket.getPublicUrl(mix.before_path).data.publicUrl,
    afterUrl: bucket.getPublicUrl(mix.after_path).data.publicUrl,
  }] : []));
});
