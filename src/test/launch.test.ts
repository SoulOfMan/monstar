import { describe, expect, it } from "vitest";
import { countdownParts, isLaunchValue, launchAllows, launchState } from "@/lib/launch";
import { settingsSchema } from "@/lib/admin-schema";

const date = "2027-01-01T00:00:00.000Z";
const at = Date.parse(date);
const on = { launch_enabled: "on", launch_date: date, launch_join_enabled: "on" };

describe("coming soon lock", () => {
  it("is off until the owner switches it on", () => {
    expect(launchState({ launch_date: date }, at - 1000).locked).toBe(false);
  });
  it("locks the site before the launch date and opens it at that moment", () => {
    expect(launchState(on, at - 1).locked).toBe(true);
    expect(launchState(on, at).locked).toBe(false);
  });
  it("stays locked with no date until it is switched off", () => {
    expect(launchState({ launch_enabled: "on" }, at * 2)).toEqual({ locked: true, joinOpen: false, date: "" });
  });
  it("keeps Join open while locked only when the owner allows it", () => {
    expect(launchState(on, at - 1).joinOpen).toBe(true);
    expect(launchState({ ...on, launch_join_enabled: "" }, at - 1).joinOpen).toBe(false);
    expect(launchState({ ...on, launch_join_enabled: "" }, at).joinOpen).toBe(true);
  });
});

describe("pages open while locked", () => {
  const open = launchState(on, at - 1);
  const closed = launchState({ ...on, launch_join_enabled: "" }, at - 1);
  it("sends every site page to the countdown", () => {
    for (const path of ["/", "/downloads", "/downloads/beats", "/bio", "/fan-map", "/administrator"]) expect(launchAllows(path, open)).toBe(false);
  });
  it("leaves the countdown, sign-in and admin reachable", () => {
    for (const path of ["/coming-soon", "/auth", "/admin", "/admin/"]) expect(launchAllows(path, closed)).toBe(true);
  });
  it("opens Join only when it is enabled", () => {
    expect(launchAllows("/join", open)).toBe(true);
    expect(launchAllows("/join", closed)).toBe(false);
  });
  it("allows everything once live", () => {
    expect(launchAllows("/downloads", launchState(on, at))).toBe(true);
  });
});

describe("countdown", () => {
  it("splits the time left into days, hours, minutes and seconds", () => {
    const left = ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
    expect(countdownParts(at, at - left)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false });
  });
  it("stops at zero", () => {
    expect(countdownParts(at, at + 5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true });
  });
});

describe("saved launch settings", () => {
  it("accepts only on/off switches and exact dates", () => {
    expect(isLaunchValue("launch_enabled", "yes")).toBe(false);
    expect(isLaunchValue("launch_date", "next friday")).toBe(false);
    expect(settingsSchema.safeParse({ values: { launch_enabled: "on", launch_date: date } }).success).toBe(true);
    expect(settingsSchema.safeParse({ values: { launch_date: "soon" } }).success).toBe(false);
  });
});
