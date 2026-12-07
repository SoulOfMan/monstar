import { getRouteApi } from "@tanstack/react-router";

const rootApi = getRouteApi("__root__");

/** Site text and short lists, loaded once by the root route and shared by every page. */
export function useSite() {
  const data = rootApi.useLoaderData();
  return { ...data, text: (key: string) => data.settings[key] ?? "" };
}

export function listNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1] ?? ""}`;
}
