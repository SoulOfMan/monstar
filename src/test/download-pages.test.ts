import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/community.functions", () => ({ listDownloads: vi.fn(), getDownload: vi.fn() }));
import { downloadItemHead, downloadsForCategory } from "@/lib/download-pages";
import { downloadCategories } from "@/lib/site-content";
import { encodeWav, snippetRange } from "@/lib/preview-snippet";
import { ratingAverage, ratingSchema } from "@/lib/download-rating";
import { canHavePreview, downloadEditSchema, exploreDestinations, previewUploadSchema, thumbnailUploadSchema } from "@/lib/admin-schema";

const resources = [
  { id: "beat", category: "beats" },
  { id: "pack", category: "packs" },
  { id: "sample", category: "samples" },
  { id: "preset", category: "presets" },
];

describe("separate download pages", () => {
  it.each([
    ["beats", "/downloads/beats", "beat"],
    ["packs", "/downloads/packs", "pack"],
    ["samples", "/downloads/samples", "sample"],
    ["presets", "/downloads/presets", "preset"],
  ] as const)("keeps %s downloads on their own page", (category, path, id) => {
    expect(downloadCategories.find(item => item.id === category)?.to).toBe(path);
    expect(downloadsForCategory(resources, category).map(item => item.id)).toEqual([id]);
    expect(exploreDestinations.find(item => item.value === `/downloads#${category}`)?.to).toBe(path);
  });
});

describe("download details and thumbnails", () => {
  const id = "3f0f6f0a-6f6b-4c58-9a57-0d7c3f5f3f10";
  it("accepts only pictures as a thumbnail", () => {
    expect(thumbnailUploadSchema.safeParse({ id, fileName: "cover.JPG" }).success).toBe(true);
    expect(thumbnailUploadSchema.safeParse({ id, fileName: "cover.webp" }).success).toBe(true);
    expect(thumbnailUploadSchema.safeParse({ id, fileName: "beat.zip" }).success).toBe(false);
    expect(thumbnailUploadSchema.safeParse({ id, fileName: "cover.png.exe" }).success).toBe(false);
  });
  it("offers a preview clip for beats, packs and samples only", () => {
    expect(["beats", "packs", "samples"].every(canHavePreview)).toBe(true);
    expect(canHavePreview("presets")).toBe(false);
  });
  it("accepts only audio as a preview", () => {
    expect(previewUploadSchema.safeParse({ id, fileName: "preview.mp3" }).success).toBe(true);
    expect(previewUploadSchema.safeParse({ id, fileName: "preview.WAV" }).success).toBe(true);
    expect(previewUploadSchema.safeParse({ id, fileName: "pack.zip" }).success).toBe(false);
    expect(previewUploadSchema.safeParse({ id, fileName: "cover.png" }).success).toBe(false);
  });
  it("keeps a full description with each download", () => {
    expect(downloadEditSchema.parse({ category: "beats", title: "Lagos Nights", description: " 102 BPM stems " }).description).toBe("102 BPM stems");
    expect(downloadEditSchema.safeParse({ category: "beats", title: "Lagos Nights", description: "x".repeat(4001) }).success).toBe(false);
  });
  it("gives each download its own search title and share picture", () => {
    const head = downloadItemHead([], { title: "Lagos Nights", category: "beats", detail: "102 BPM", description: "", thumbnailUrl: "https://example.com/a.jpg" });
    expect(head.meta).toContainEqual({ title: "Lagos Nights | Beats | MonStar" });
    expect(head.meta).toContainEqual({ property: "og:image", content: "https://example.com/a.jpg" });
    expect(downloadItemHead([], undefined).meta).toContainEqual({ name: "robots", content: "noindex" });
  });
});

describe("preview snippet", () => {
  it("plays 40 seconds from where the admin starts it", () => {
    expect(snippetRange(180, 65)).toEqual({ start: 65, end: 105, whole: false });
  });
  it("keeps the snippet inside the track", () => {
    expect(snippetRange(180, 170)).toEqual({ start: 140, end: 180, whole: false });
    expect(snippetRange(180, -5).start).toBe(0);
  });
  it("plays a clip of 40 seconds or less in full", () => {
    expect(snippetRange(25, 10)).toEqual({ start: 0, end: 25, whole: true });
    expect(snippetRange(40, 0).whole).toBe(true);
  });
  it("writes only the chosen part as a WAV file", () => {
    const track = Float32Array.from({ length: 100 }, () => 0.5);
    const wav = new DataView(encodeWav([track, track], 44100, 10, 50, false));
    expect(wav.byteLength).toBe(44 + 40 * 2 * 2);
    expect(wav.getUint16(22, true)).toBe(2);
    expect(wav.getUint32(24, true)).toBe(44100);
    expect(wav.getInt16(44, true)).toBe(Math.round(0.5 * 32767));
  });
});

describe("star ratings", () => {
  const resourceId = "3f0f6f0a-6f6b-4c58-9a57-0d7c3f5f3f10";
  const device = "0b9d6c1e-7a1f-4a52-9d0e-2f6c1b7a9e11";
  it("accepts one to five whole stars only", () => {
    expect(ratingSchema.safeParse({ resourceId, device, stars: 1 }).success).toBe(true);
    expect(ratingSchema.safeParse({ resourceId, device, stars: 5 }).success).toBe(true);
    expect(ratingSchema.safeParse({ resourceId, device, stars: 0 }).success).toBe(false);
    expect(ratingSchema.safeParse({ resourceId, device, stars: 6 }).success).toBe(false);
    expect(ratingSchema.safeParse({ resourceId, device, stars: 4.5 }).success).toBe(false);
  });
  it("needs a device id, so each device rates once", () => {
    expect(ratingSchema.safeParse({ resourceId, device: "", stars: 4 }).success).toBe(false);
  });
  it("shows the average to one decimal, and nothing before the first rating", () => {
    expect(ratingAverage(9, 2)).toBe(4.5);
    expect(ratingAverage(13, 3)).toBe(4.3);
    expect(ratingAverage(0, 0)).toBeNull();
  });
});

describe("star fill", () => {
  it("fills whole stars up to the average and part of the next one", async () => {
    const { starFill } = await import("@/components/site/download-rating");
    expect(starFill(4.5, 4)).toBe(1);
    expect(starFill(4.5, 5)).toBeCloseTo(0.5);
    expect(starFill(3.5, 4)).toBeCloseTo(0.5);
    expect(starFill(5, 5)).toBe(1);
    expect(starFill(1, 2)).toBe(0);
  });
});
