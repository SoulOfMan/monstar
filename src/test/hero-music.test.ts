import { describe, expect, it } from "vitest";
import { heroMusicPath, settingsSchema } from "@/lib/admin-schema";

describe("home page music", () => {
  const track = "hero/1765400000000-intro.mp3";
  it("plays the uploaded track only while the switch is on", () => {
    expect(heroMusicPath({ hero_music_enabled: "on", hero_music_path: track })).toBe(track);
    expect(heroMusicPath({ hero_music_enabled: "", hero_music_path: track })).toBe("");
  });
  it("stays silent with no track or a path outside the music folder", () => {
    expect(heroMusicPath({ hero_music_enabled: "on", hero_music_path: "" })).toBe("");
    expect(heroMusicPath({ hero_music_enabled: "on", hero_music_path: "other/1-intro.mp3" })).toBe("");
    expect(heroMusicPath({ hero_music_enabled: "on", hero_music_path: "hero/1-notes.pdf" })).toBe("");
  });
  it("lets Site text saves change the switch and labels but never the track", () => {
    expect(settingsSchema.safeParse({ values: { hero_music_enabled: "", hero_music_mute: "Mute" } }).success).toBe(true);
    expect(settingsSchema.safeParse({ values: { hero_music_enabled: "yes" } }).success).toBe(false);
    expect(settingsSchema.safeParse({ values: { hero_music_path: track } }).success).toBe(false);
  });
});
