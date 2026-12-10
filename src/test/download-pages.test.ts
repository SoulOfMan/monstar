import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/community.functions", () => ({ listDownloads: vi.fn(), getDownload: vi.fn() }));
import { downloadItemHead, downloadsForCategory } from "@/lib/download-pages";
import { downloadCategories } from "@/lib/site-content";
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
