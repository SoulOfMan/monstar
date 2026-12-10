import { z } from "zod";
import { isLaunchValue } from "./launch";
import { spotifyArtistId, spotifyReleaseUrl } from "./spotify";
import { socialPlatformIds } from "./social-platforms";

export const DOWNLOAD_BUCKET = "monstar-downloads";
// Before/after audio is streamed in the page, so this bucket is public; uploads still need an admin-issued link.
export const MIX_BUCKET = "monstar-mixes";
// Download pictures are shown on public pages, so this bucket is public; uploads still need an admin-issued link.
export const THUMBNAIL_BUCKET = "monstar-thumbnails";
export const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;
// Preview clips are streamed on public pages, so this bucket is public too; only beats, packs and samples have one.
export const PREVIEW_BUCKET = "monstar-previews";
export const PREVIEW_MAX_BYTES = 20 * 1024 * 1024;
export const previewKinds: readonly string[] = ["beats", "packs", "samples"];
export const canHavePreview = (category: string) => previewKinds.includes(category);
export const isPreviewName = (fileName: string) => /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(fileName.trim());
export const isThumbnailName = (fileName: string) => /\.(jpe?g|png|webp)$/i.test(fileName.trim());
// The home page's background track is streamed to every visitor, so this bucket is public; uploads still need an admin-issued link.
export const MUSIC_BUCKET = "monstar-music";
export const MUSIC_MAX_BYTES = 30 * 1024 * 1024;
export const MUSIC_FOLDER = "hero";
export const mixSlots = ["before", "after"] as const;
export type MixSlot = (typeof mixSlots)[number];
export const downloadKinds = ["beats", "packs", "samples", "presets"] as const;
export const tipSections = ["music", "recording", "creating", "networking"] as const;
export const entryKinds = ["tutorial", "tip", "motivation", "testimonial", "explore", "credit", "social", "technique", "release"] as const;
export type EntryKind = (typeof entryKinds)[number];

const id = z.string().uuid();
export const idSchema = z.object({ id });

export const downloadEditSchema = z.object({
  id: id.optional(),
  category: z.enum(downloadKinds),
  title: z.string().trim().min(1, "Enter a title.").max(160),
  detail: z.string().trim().max(300).default(""),
  description: z.string().trim().max(4000).default(""),
});
export const thumbnailUploadSchema = z.object({
  id,
  fileName: z.string().trim().min(1).max(200).refine(isThumbnailName, "Choose a JPG, PNG or WebP picture."),
});
export const previewUploadSchema = z.object({
  id,
  fileName: z.string().trim().min(1).max(200).refine(isPreviewName, "Choose an audio file (MP3, WAV, M4A, AAC, OGG or FLAC)."),
});

export const musicUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(200).refine(isPreviewName, "Choose an audio file (MP3, WAV, M4A, AAC, OGG or FLAC)."),
});
export const musicAttachSchema = z.object({ path: z.string().min(1).max(400) });

export const publishSchema = z.object({ id, published: z.boolean() });
export const uploadSchema = z.object({ id, fileName: z.string().trim().min(1).max(200) });
export const attachSchema = z.object({ id, path: z.string().min(1).max(400) });

export const mixEditSchema = z.object({
  id: id.optional(),
  title: z.string().trim().min(1, "Enter a track title.").max(160),
  detail: z.string().trim().max(600).default(""),
});
export const mixUploadSchema = z.object({ id, slot: z.enum(mixSlots), fileName: z.string().trim().min(1).max(200) });
export const mixAttachSchema = z.object({ id, slot: z.enum(mixSlots), path: z.string().min(1).max(400) });

// Pages an Explore tile can open. Fixed here because each one must be a real page of the site.
export const exploreDestinations = [
  { value: "/downloads#beats", label: "Downloads — Beats", to: "/downloads/beats", hash: "" },
  { value: "/downloads#packs", label: "Downloads — Producer packs", to: "/downloads/packs", hash: "" },
  { value: "/downloads#samples", label: "Downloads — Samples", to: "/downloads/samples", hash: "" },
  { value: "/downloads#presets", label: "Downloads — Presets", to: "/downloads/presets", hash: "" },
  { value: "/downloads", label: "Downloads — all", to: "/downloads", hash: "" },
  { value: "/tutorials", label: "Tutorials", to: "/tutorials", hash: "" },
  { value: "/tips#music", label: "Tips — Music", to: "/tips", hash: "music" },
  { value: "/tips#recording", label: "Tips — Recording", to: "/tips", hash: "recording" },
  { value: "/tips#creating", label: "Tips — Creating", to: "/tips", hash: "creating" },
  { value: "/tips#networking", label: "Tips — Networking", to: "/tips", hash: "networking" },
  { value: "/tips", label: "Tips — all", to: "/tips", hash: "" },
  { value: "/mixing-mastering", label: "Mixing & Mastering", to: "/mixing-mastering", hash: "" },
  { value: "/motivation", label: "Music motivation", to: "/motivation", hash: "" },
  { value: "/bio", label: "Bio", to: "/bio", hash: "" },
  { value: "/fan-map", label: "Fan map", to: "/fan-map", hash: "" },
  { value: "/join", label: "Join", to: "/join", hash: "" },
] as const;

// Every piece of single-use site text the owner can edit. Only the keys and admin labels live here; the words live in the database.
export const settingsGroups = [
  { title: "Home: opening", fields: [
    { key: "hero_role", label: "Small line above the name" },
    { key: "hero_title", label: "Big name" },
    { key: "hero_button", label: "Main button" },
    { key: "latest_beat_url", label: "Latest beat link", hint: "Paste a link to switch on the “Listen to latest beat” button." },
    { key: "hero_tagline", label: "Scrolling line" },
    { key: "hero_tagline_accent", label: "Scrolling line, highlighted ending" },
  ] },
  { title: "Home: About", fields: [
    { key: "about_eyebrow", label: "Small line above the heading" },
    { key: "about_heading", label: "Heading" },
    { key: "about_lead", label: "Intro sentence", long: true },
    { key: "about_credits_intro", label: "Sentence before the list of credits", long: true },
    { key: "about_bio_link", label: "Link to the Bio page", hint: "Leave empty to hide the link." },
  ] },
  { title: "Home: scrolling credits", fields: [
    { key: "credits_eyebrow", label: "Small line above the heading" },
    { key: "credits_heading", label: "Heading" },
  ] },
  { title: "Home: releases", fields: [
    { key: "releases_eyebrow", label: "Small line above the heading" },
    { key: "releases_heading", label: "Heading" },
  ] },
  { title: "Home: Explore, Testimonials and Contact", fields: [
    { key: "explore_eyebrow", label: "Explore: small line" },
    { key: "explore_heading", label: "Explore: heading" },
    { key: "explore_button", label: "Explore: button" },
    { key: "testimonials_eyebrow", label: "Testimonials: small line" },
    { key: "testimonials_heading", label: "Testimonials: heading" },
    { key: "contact_eyebrow", label: "Contact: small line" },
    { key: "contact_heading", label: "Contact: heading" },
    { key: "contact_email", label: "Contact email" },
    { key: "footer_text", label: "Footer line" },
    { key: "footer_credit", label: "Footer: site credit" },
    { key: "footer_credit_url", label: "Footer: site credit link", hint: "Where the site credit opens." },
  ] },
  { title: "Bio page", fields: [
    { key: "bio_title", label: "Heading" },
    { key: "bio_intro", label: "Intro", long: true },
    { key: "bio_lead", label: "Opening paragraph", long: true },
  ] },
  { title: "Downloads page", fields: [
    { key: "downloads_otp_heading", label: "Download confirmation: heading" },
    { key: "downloads_otp_member_text", label: "Download confirmation: member text" },
    { key: "downloads_otp_email_label", label: "Download confirmation: email label" },
    { key: "downloads_otp_send", label: "Download confirmation: send" },
    { key: "downloads_otp_sending", label: "Download confirmation: sending" },
    { key: "downloads_otp_code_text", label: "Download confirmation: code text" },
    { key: "downloads_otp_code_label", label: "Download confirmation: code label" },
    { key: "downloads_otp_confirm", label: "Download confirmation: confirm" },
    { key: "downloads_otp_checking", label: "Download confirmation: checking" },
    { key: "downloads_otp_resend", label: "Download confirmation: resend" },
    { key: "downloads_otp_change", label: "Download confirmation: change" },
    { key: "downloads_otp_cancel", label: "Download confirmation: cancel" },
    { key: "downloads_otp_ready", label: "Download confirmation: ready" },
    { key: "downloads_otp_save", label: "Download confirmation: save" },
    { key: "downloads_otp_join", label: "Download confirmation: join" },
    { key: "downloads_otp_error_member", label: "Download confirmation: error member" },
    { key: "downloads_otp_error_invalid", label: "Download confirmation: error invalid" },
    { key: "downloads_otp_error_expired", label: "Download confirmation: error expired" },
    { key: "downloads_otp_error_check", label: "Download confirmation: error check" },
    { key: "downloads_otp_error_unavailable", label: "Download confirmation: error unavailable" },
    { key: "downloads_otp_error_failed", label: "Download confirmation: error failed" },
    { key: "downloads_intro", label: "Intro", long: true },
    { key: "downloads_beats_description", label: "Beats description" },
    { key: "downloads_packs_description", label: "Producer packs description" },
    { key: "downloads_samples_description", label: "Samples description" },
    { key: "downloads_presets_description", label: "Presets description" },
    { key: "downloads_item_button", label: "Download page: download button" },
    { key: "downloads_item_view", label: "Download list: details link" },
    { key: "downloads_item_back", label: "Download page: back link", hint: "The type name is added after it, for example: Back to Beats." },
    { key: "downloads_item_about", label: "Download page: description heading" },
    { key: "downloads_item_preview", label: "Download page: preview player heading" },
    { key: "downloads_item_member", label: "Download page: members note", long: true },
    { key: "downloads_item_missing", label: "Download page: message when a download is gone" },
    { key: "downloads_rating_heading", label: "Ratings: heading" },
    { key: "downloads_rating_none", label: "Ratings: message before anyone has rated" },
    { key: "downloads_rating_summary", label: "Ratings: average line", hint: "Keep {average} and {count}; they are replaced with the real numbers." },
    { key: "downloads_rating_thanks", label: "Ratings: thank-you message" },
    { key: "downloads_rating_error", label: "Ratings: message when a rating could not be saved" },
    { key: "donate_heading", label: "Donation: heading" },
    { key: "donate_text", label: "Donation: short message", long: true },
    { key: "donate_button", label: "Donation: button", hint: "Used on download pages and in the footer. Leave empty to hide donations." },
    { key: "donate_soon", label: "Donation: message shown until payments are connected", long: true },
    { key: "donate_url", label: "Donation: payment link", hint: "Shared by every donation button on download pages and in the footer." },
  ] },
  { title: "Tutorials, Tips, Motivation, Join and Fan map pages", fields: [
    { key: "tutorials_intro", label: "Tutorials intro", long: true },
    { key: "tips_intro", label: "Tips intro", long: true },
    { key: "tips_music_intro", label: "Music tips line" },
    { key: "tips_recording_intro", label: "Recording tips line" },
    { key: "tips_creating_intro", label: "Creating tips line" },
    { key: "tips_networking_intro", label: "Networking line" },
    { key: "motivation_intro", label: "Motivation intro", long: true },
    { key: "join_intro", label: "Join intro", long: true },
    { key: "join_code_text", label: "Join: line above the code box", hint: "{email} becomes the address the code was sent to." },
    { key: "join_code_button", label: "Join: confirm button" },
    { key: "join_code_resend", label: "Join: send a new code" },
    { key: "join_code_change", label: "Join: use a different email" },
    { key: "join_done", label: "Join: message after confirming", long: true },
    { key: "fanmap_intro", label: "Fan map intro", long: true },
    { key: "fanmap_button", label: "Fan map button" },
  ] },
  { title: "Emails", fields: [
    { key: "email_from_name", label: "Sender name" },
    { key: "email_from_address", label: "Sender address", hint: "Must end in a domain verified with your email service. Leave empty to stop all emails." },
    { key: "email_notify_address", label: "Send new-member notices to", hint: "Also where replies to your emails go. Leave empty to stop the notices." },
    { key: "email_code_subject", label: "Code: subject", hint: "Sent when someone joins, to confirm their email. {code} becomes the 6-digit code." },
    { key: "email_code_heading", label: "Code: heading" },
    { key: "email_code_text", label: "Code: message", long: true, hint: "Keep {code} in the message. {name} becomes their name." },
    { key: "email_welcome_subject", label: "Welcome: subject", hint: "Sent once to each new member. {name} becomes their name. Leave empty to switch this email off." },
    { key: "email_welcome_heading", label: "Welcome: heading" },
    { key: "email_welcome_text", label: "Welcome: message", long: true },
    { key: "email_welcome_button", label: "Welcome: button", hint: "Opens the Downloads page." },
    { key: "email_download_code_subject", label: "Download code: subject", hint: "{name}, {title} and {code} are filled in." },
    { key: "email_download_code_heading", label: "Download code: heading" },
    { key: "email_download_code_text", label: "Download code: message", long: true },
    { key: "email_download_subject", label: "Download: subject", hint: "Sent with each download. {name} and {title} are filled in. Leave empty to switch this email off." },
    { key: "email_download_heading", label: "Download: heading" },
    { key: "email_download_text", label: "Download: message", long: true },
    { key: "email_download_button", label: "Download: button" },
    { key: "email_download_note", label: "Download: small note under the button" },
  ] },
  { title: "Mixing & Mastering page", fields: [
    { key: "mixing_eyebrow", label: "Small line above the heading" },
    { key: "mixing_title", label: "Heading" },
    { key: "mixing_intro", label: "Intro", long: true },
    { key: "mixing_techniques_heading", label: "Techniques: heading" },
    { key: "mixing_techniques_empty", label: "Techniques: line shown while the list is empty" },
    { key: "mixing_compare_heading", label: "Before & after: heading" },
    { key: "mixing_compare_intro", label: "Before & after: intro", long: true },
    { key: "mixing_compare_empty", label: "Before & after: line shown while there are no tracks" },
    { key: "mixing_before_label", label: "Switch: name of the first version" },
    { key: "mixing_after_label", label: "Switch: name of the second version" },
    { key: "mixing_cta_heading", label: "Closing: heading" },
    { key: "mixing_cta_text", label: "Closing: sentence", long: true },
    { key: "mixing_cta_button", label: "Closing: button", hint: "Opens an email to your contact email." },
  ] },
] as const satisfies readonly { title: string; fields: readonly { key: string; label: string; hint?: string; long?: boolean }[] }[];

// What search engines and link previews show for each page.
const seoPages = [["home", "Home page", "seo"], ["downloads", "Downloads", "seo_downloads"], ["tutorials", "Tutorials", "seo_tutorials"], ["tips", "Tips", "seo_tips"], ["mixing", "Mixing & Mastering", "seo_mixing"],
  ["motivation", "Motivation", "seo_motivation"], ["bio", "Bio", "seo_bio"], ["join", "Join", "seo_join"], ["fanmap", "Fan map", "seo_fanmap"]] as const;
export const seoGroups = seoPages.map(([, title, prefix]) => ({
  title,
  fields: [
    { key: `${prefix}_title`, label: "Title in search results", hint: "Aim for about 60 characters, with the most important words first.", ideal: 60 },
    { key: `${prefix}_description`, label: "Description in search results", hint: "Aim for about 150 characters.", long: true, ideal: 150 },
  ],
}));

// The coming soon page: its switches and date, then its wording.
export const launchGroups = [
  { title: "Switch and date", fields: [
    { key: "launch_enabled", label: "Show the coming soon page", kind: "switch", hint: "While on, visitors see the countdown instead of the site. The site opens by itself at the launch date." },
    { key: "launch_join_enabled", label: "Keep Join open while the site is locked", kind: "switch", hint: "Adds a Join button under the countdown so people can sign up before launch." },
    { key: "launch_date", label: "Launch date and time", kind: "date", hint: "In your own local time. Leave empty to show the page without a countdown until you switch it off." },
  ] },
  { title: "Wording", fields: [
    { key: "launch_eyebrow", label: "Small line above the heading" },
    { key: "launch_heading", label: "Heading" },
    { key: "launch_message", label: "Message", long: true },
    { key: "launch_join_button", label: "Join button" },
    { key: "launch_days", label: "Countdown: days label" },
    { key: "launch_hours", label: "Countdown: hours label" },
    { key: "launch_minutes", label: "Countdown: minutes label" },
    { key: "launch_seconds", label: "Countdown: seconds label" },
  ] },
] as const;

// The home page music: its switch and the wording of the floating button. The track itself is set only by an upload.
export const heroMusicGroups = [
  { title: "Switch and button", fields: [
    { key: "hero_music_enabled", label: "Play the music on the home page", kind: "switch", hint: "While off, the track stays saved but visitors hear nothing and see no button." },
    { key: "hero_music_mute", label: "Button label while playing" },
    { key: "hero_music_unmute", label: "Button label while silent" },
  ] },
] as const;

/** The track visitors hear: none while the switch is off or nothing valid is uploaded. */
export function heroMusicPath(settings: Record<string, string>) {
  const path = settings["hero_music_path"] ?? "";
  return settings["hero_music_enabled"] === "on" && ownsStoragePath(MUSIC_FOLDER, path) && isPreviewName(path) ? path : "";
}

const settingKeys = new Set<string>([...settingsGroups, ...seoGroups, ...launchGroups, ...heroMusicGroups].flatMap((group) => group.fields.map((field) => field.key)));
export const settingsSchema = z.object({
  values: z.record(z.string(), z.string().trim().max(600))
    .refine((values) => Object.keys(values).every((key) => settingKeys.has(key)), "Unknown site text.")
    .refine((values) => Object.entries(values).every(([key, value]) => isLaunchValue(key, value)), "Check the launch date.")
    .refine((values) => ["", "on", undefined].includes(values["hero_music_enabled"]), "Check the music switch."),
});
export const moveSchema = z.object({ id, direction: z.enum(["up", "down"]) });

const webLink = /^https?:\/\/\S+$/i;
export const entrySchema = z
  .object({
    id: id.optional(),
    kind: z.enum(entryKinds),
    section: z.enum(tipSections).nullable().default(null),
    label: z.string().trim().max(80).nullable().default(null),
    title: z.string().trim().min(1, "Enter a title.").max(160),
    body: z.string().trim().max(2000).default(""),
    steps: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
    link: z.string().trim().max(500).default(""),
    published: z.boolean().default(true),
  })
  .superRefine((entry, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (entry.kind === "tip" && entry.section === null) issue("section", "Choose a topic for this tip.");
    if (entry.kind === "tutorial" && entry.link !== "" && !webLink.test(entry.link)) issue("link", "Links must start with https://");
    if (entry.kind === "testimonial" && entry.body === "") issue("body", "Enter the quote.");
    if (entry.kind === "explore" && !exploreDestinations.some((destination) => destination.value === entry.link)) issue("link", "Choose a page for this tile to open.");
    if (entry.kind === "credit" && entry.link !== "" && spotifyArtistId(entry.link) === null) issue("link", "Paste the link to the artist's Spotify page, starting with https://open.spotify.com/artist/");
    if (entry.kind === "release" && spotifyReleaseUrl(entry.link) === null) issue("link", "Paste the link to a song, EP or album on Spotify, starting with https://open.spotify.com/");
    if (entry.kind === "social") {
      if (!socialPlatformIds.some((platform) => platform === entry.label)) issue("label", "Choose a platform.");
      if (!webLink.test(entry.link)) issue("link", "Paste the full link, starting with https://");
    }
  });

/** A before/after track may go live only when both versions are there to compare. */
export function canPublishMix(hasBefore: boolean, hasAfter: boolean) {
  return hasBefore && hasAfter;
}

/** A listing may go live only when visitors would actually receive a file. */
export function canPublishDownload(hasFile: boolean) {
  return hasFile;
}

/** Files are stored under their listing's id, so one listing can never point at another's file. */
export function storagePathFor(resourceId: string, fileName: string, now: number) {
  const safe = fileName.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || "file";
  return `${resourceId}/${now}-${safe}`;
}
export function ownsStoragePath(resourceId: string, path: string) {
  return path.startsWith(`${resourceId}/`) && !path.includes("..") && path.split("/").length === 2;
}
export function fileNameFromPath(path: string) {
  return (path.split("/").pop() ?? path).replace(/^\d+-/, "");
}
