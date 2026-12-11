import { useEffect, useState } from "react";
import { queryOptions } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { loadSupabase } from "./supabase-lazy";
import { getLaunchState } from "./content.functions";

const rootApi = getRouteApi("__root__");

/** Whether the coming soon page is up; rechecked every half minute so the site opens by itself at launch. */
export const launchQuery = queryOptions({ queryKey: ["launch"], queryFn: () => getLaunchState(), staleTime: 30_000 });

/** Site text and short lists, loaded once by the root route and shared by every page. */
export function useSite() {
  const data = rootApi.useLoaderData();
  return { ...data, text: (key: string) => data.settings[key] ?? "" };
}

/** True while visitors are held at the coming soon page. Someone signed in (the owner) keeps the full site. */
export function useLocked() {
  const { launch } = useSite();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!launch.locked) return;
    let live = true;
    void loadSupabase().then((supabase) => supabase.auth.getSession()).then(({ data }) => { if (live) setSignedIn(data.session !== null); });
    return () => { live = false; };
  }, [launch.locked]);
  return launch.locked && !signedIn;
}

export function listNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1] ?? ""}`;
}
