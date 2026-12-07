import { describe, expect, it } from "vitest";
import { canPublishDownload, entrySchema, fileNameFromPath, ownsStoragePath, storagePathFor } from "@/lib/admin-schema";

const id = "3f2b0c1e-6a55-4a0e-9d0b-0c9f5a1b2c3d";

describe("admin content rules", () => {
  it("only lets a download go live once it has a file", () => {
    expect(canPublishDownload(false)).toBe(false);
    expect(canPublishDownload(true)).toBe(true);
  });

  it("keeps each uploaded file under its own listing", () => {
    const path = storagePathFor(id, "Lagos Nights (102 bpm).wav", 1700000000000);
    expect(ownsStoragePath(id, path)).toBe(true);
    expect(fileNameFromPath(path)).toBe("Lagos-Nights-102-bpm-.wav");
    expect(ownsStoragePath(id, "11111111-1111-4111-8111-111111111111/1-x.wav")).toBe(false);
    expect(ownsStoragePath(id, `${id}/../other/1-x.wav`)).toBe(false);
  });

  it("requires a topic for a tip and rejects unsafe tutorial links", () => {
    expect(entrySchema.safeParse({ kind: "tip", title: "Leave space", section: null }).success).toBe(false);
    expect(entrySchema.safeParse({ kind: "tip", title: "Leave space", section: "music" }).success).toBe(true);
    expect(entrySchema.safeParse({ kind: "tutorial", title: "Drums", link: "javascript:alert(1)" }).success).toBe(false);
    expect(entrySchema.safeParse({ kind: "tutorial", title: "Drums", link: "https://youtu.be/abc" }).success).toBe(true);
  });
});
