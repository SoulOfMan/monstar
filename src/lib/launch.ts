// Rules for the coming soon page: when the site is locked, which pages stay open, and the countdown numbers.
export type LaunchState = { locked: boolean; joinOpen: boolean; date: string };

export const launchKeys = ["launch_enabled", "launch_date", "launch_join_enabled"] as const;
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** The site is locked while the switch is on and the launch date (if one is set) has not arrived yet. */
export function launchState(settings: Record<string, string>, now: number): LaunchState {
  const at = Date.parse(settings["launch_date"] ?? "");
  const hasDate = Number.isFinite(at);
  const locked = settings["launch_enabled"] === "on" && !(hasDate && now >= at);
  return { locked, joinOpen: !locked || settings["launch_join_enabled"] === "on", date: hasDate ? new Date(at).toISOString() : "" };
}

/** Pages a visitor may open: everything once live; while locked only the countdown, the admin, sign-in and (if kept open) Join. */
export function launchAllows(path: string, state: LaunchState) {
  if (!state.locked) return true;
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (clean === "/coming-soon" || clean === "/auth" || clean === "/admin" || clean.startsWith("/admin/")) return true;
  return clean === "/join" && state.joinOpen;
}

export function countdownParts(target: number, now: number) {
  const total = Math.max(0, Math.floor((target - now) / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60, done: total === 0 };
}

/** Switches hold "on" or nothing, and the date is empty or an exact moment, so a bad save can never lock the site by accident. */
export function isLaunchValue(key: string, value: string) {
  if (key === "launch_enabled" || key === "launch_join_enabled") return value === "" || value === "on";
  if (key === "launch_date") return value === "" || (isoDate.test(value) && Number.isFinite(Date.parse(value)));
  return true;
}
