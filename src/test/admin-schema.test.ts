import { describe, expect, it } from "vitest";
import { canPublishMix, mixUploadSchema, canPublishDownload, downloadEditSchema, downloadKinds, entrySchema, fileNameFromPath, ownsStoragePath, settingsSchema, storagePathFor } from "@/lib/admin-schema";
import { downloadCategories } from "@/lib/site-content";
import { isSpotifyImage, spotifyArtistId, spotifyReleaseUrl } from "@/lib/spotify";

const id = "3f2b0c1e-6a55-4a0e-9d0b-0c9f5a1b2c3d";

describe("admin content rules", () => {
  it("uses Beats instead of a separate Instrumentals category everywhere", () => {
    expect(downloadKinds).toEqual(["beats", "packs", "samples", "presets"]);
    expect(downloadCategories.map((category) => category.id)).toEqual([...downloadKinds]);
    expect(downloadEditSchema.safeParse({ category: "beats", title: "Afrobeats" }).success).toBe(true);
    expect(downloadEditSchema.safeParse({ category: "instrumentals", title: "Afrobeats" }).success).toBe(false);
    expect(entrySchema.safeParse({ kind: "explore", title: "Instrumentals", link: "/downloads#instrumentals" }).success).toBe(false);
    expect(settingsSchema.safeParse({ values: { downloads_instrumentals_description: "Duplicate" } }).success).toBe(false);
  });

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

  it("accepts only a Spotify artist page as a credit's link", () => {
    const credit = { kind: "credit", title: "Davido" };
    expect(entrySchema.safeParse(credit).success).toBe(true);
    expect(entrySchema.safeParse({ ...credit, link: "https://open.spotify.com/artist/0Y3agQaa6g2r0YmHPOO9rh?si=abc" }).success).toBe(true);
    expect(entrySchema.safeParse({ ...credit, link: "https://open.spotify.com/intl-fr/artist/0Y3agQaa6g2r0YmHPOO9rh" }).success).toBe(true);
    expect(spotifyArtistId("https://open.spotify.com/artist/0Y3agQaa6g2r0YmHPOO9rh?si=abc")).toBe("0Y3agQaa6g2r0YmHPOO9rh");
    expect(entrySchema.safeParse({ ...credit, link: "https://open.spotify.com/track/0Y3agQaa6g2r0YmHPOO9rh" }).success).toBe(false);
    expect(entrySchema.safeParse({ ...credit, link: "https://evil.example/artist/0Y3agQaa6g2r0YmHPOO9rh" }).success).toBe(false);
    expect(isSpotifyImage("https://image-cdn-fa.spotifycdn.com/image/ab6761610000517") ).toBe(true);
    expect(isSpotifyImage("https://i.scdn.co/image/ab6761610000517")).toBe(true);
    expect(isSpotifyImage("https://evil.example/spotifycdn.com/x.jpg")).toBe(false);
    expect(isSpotifyImage("http://i.scdn.co/image/x")).toBe(false);
  });

  it("only accepts streaming links for a known platform with a full web address", () => {
    const link = { kind: "social", title: "Spotify", label: "spotify", link: "https://open.spotify.com/artist/abc" };
    expect(entrySchema.safeParse(link).success).toBe(true);
    expect(entrySchema.safeParse({ ...link, label: "myspace" }).success).toBe(false);
    expect(entrySchema.safeParse({ ...link, link: "spotify.com/abc" }).success).toBe(false);
  });

  it("only lets an Explore tile open a real page of the site", () => {
    expect(entrySchema.safeParse({ kind: "explore", title: "Beats", link: "/downloads#beats" }).success).toBe(true);
    expect(entrySchema.safeParse({ kind: "explore", title: "Beats", link: "https://elsewhere.example" }).success).toBe(false);
  });

  it("accepts only a Spotify song or album link for a release", () => {
    const release = { kind: "release", title: "New single" };
    expect(entrySchema.safeParse(release).success).toBe(false);
    expect(entrySchema.safeParse({ ...release, link: "https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy?si=abc" }).success).toBe(true);
    expect(entrySchema.safeParse({ ...release, link: "https://open.spotify.com/intl-fr/track/4aawyAB9vmqN3uQ7FjRGTy" }).success).toBe(true);
    expect(entrySchema.safeParse({ ...release, link: "https://open.spotify.com/artist/0Y3agQaa6g2r0YmHPOO9rh" }).success).toBe(false);
    expect(entrySchema.safeParse({ ...release, link: "https://evil.example/album/4aawyAB9vmqN3uQ7FjRGTy" }).success).toBe(false);
    expect(spotifyReleaseUrl("https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy?si=abc")).toBe("https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy");
  });

  it("rejects site text for boxes that do not exist", () => {
    expect(settingsSchema.safeParse({ values: { hero_title: "MONSTAR" } }).success).toBe(true);
    expect(settingsSchema.safeParse({ values: { is_admin: "true" } }).success).toBe(false);
    expect(settingsSchema.safeParse({ values: { seo_downloads_title: "Free beats" } }).success).toBe(true);
  });

  it("only lets a before/after track go live once both versions are uploaded", () => {
    expect(canPublishMix(false, false)).toBe(false);
    expect(canPublishMix(true, false)).toBe(false);
    expect(canPublishMix(false, true)).toBe(false);
    expect(canPublishMix(true, true)).toBe(true);
  });

  it("only accepts a before or an after file for a track", () => {
    expect(mixUploadSchema.safeParse({ id, slot: "before", fileName: "rough.mp3" }).success).toBe(true);
    expect(mixUploadSchema.safeParse({ id, slot: "after", fileName: "master.wav" }).success).toBe(true);
    expect(mixUploadSchema.safeParse({ id, slot: "middle", fileName: "x.mp3" }).success).toBe(false);
  });

  it("accepts a technique and lets an Explore tile open the Mixing & Mastering page", () => {
    expect(entrySchema.safeParse({ kind: "technique", title: "Parallel compression", label: "Mixing", steps: ["Send drums to a bus"] }).success).toBe(true);
    expect(entrySchema.safeParse({ kind: "technique", title: "" }).success).toBe(false);
    expect(entrySchema.safeParse({ kind: "explore", title: "Mixing & Mastering", link: "/mixing-mastering" }).success).toBe(true);
  });
});
