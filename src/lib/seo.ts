// Search titles and descriptions come from the admin-managed site text that the root route loads.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export function pageHead(matches: ReadonlyArray<{ routeId: string; loaderData?: unknown }>, page: string, fallback: { title?: string; description?: string } = {}) {
  const root = matches.find((match) => match.routeId === "__root__")?.loaderData;
  const settings = isRecord(root) && isRecord(root["settings"]) ? root["settings"] : {};
  const read = (key: string) => { const value = settings[key]; return typeof value === "string" ? value : ""; };
  const title = read(`seo_${page}_title`) || fallback.title || read("seo_title") || "MonStar";
  const description = read(`seo_${page}_description`) || fallback.description || read("seo_description");
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
