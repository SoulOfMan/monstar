import { z } from "zod";

export const DOWNLOAD_BUCKET = "monstar-downloads";
export const downloadKinds = ["beats", "instrumentals", "packs", "samples", "presets"] as const;
export const tipSections = ["music", "recording", "creating", "networking"] as const;
export const entryKinds = ["tutorial", "tip", "motivation"] as const;
export type EntryKind = (typeof entryKinds)[number];

const id = z.string().uuid();
export const idSchema = z.object({ id });

export const downloadEditSchema = z.object({
  id: id.optional(),
  category: z.enum(downloadKinds),
  title: z.string().trim().min(1, "Enter a title.").max(160),
  detail: z.string().trim().max(300).default(""),
});

export const publishSchema = z.object({ id, published: z.boolean() });
export const uploadSchema = z.object({ id, fileName: z.string().trim().min(1).max(200) });
export const attachSchema = z.object({ id, path: z.string().min(1).max(400) });

export const entrySchema = z
  .object({
    id: id.optional(),
    kind: z.enum(entryKinds),
    section: z.enum(tipSections).nullable().default(null),
    label: z.string().trim().max(40).nullable().default(null),
    title: z.string().trim().min(1, "Enter a title.").max(160),
    body: z.string().trim().max(2000).default(""),
    steps: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
    link: z
      .string()
      .trim()
      .max(500)
      .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), "Links must start with https://")
      .default(""),
    published: z.boolean().default(true),
  })
  .refine((entry) => entry.kind !== "tip" || entry.section !== null, { message: "Choose a topic for this tip.", path: ["section"] });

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
