import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { getDownload, listDownloads } from "./community.functions";
import { downloadCategories } from "./site-content";
import { pageHead } from "./seo";

export type DownloadCategory = (typeof downloadCategories)[number]["id"];
export const downloadsQuery = queryOptions({ queryKey: ["downloads"], queryFn: () => listDownloads() });
export const downloadQuery = (slug: string) => queryOptions({
  queryKey: ["downloads", slug],
  queryFn: async () => {
    const item = await getDownload({ data: { slug } });
    if (!item) throw notFound();
    return item;
  },
});

export function downloadsForCategory<T extends { category: string }>(resources: T[], category: DownloadCategory) {
  return resources.filter((resource) => resource.category === category);
}

export function downloadPageHead(matches: Parameters<typeof pageHead>[0], category: DownloadCategory) {
  const head = pageHead(matches, "downloads");
  const label = downloadCategories.find((item) => item.id === category)?.title ?? category;
  return { meta: head.meta.map((meta) => {
    if ("title" in meta) return { title: `${label} | ${meta.title}` };
    if (meta.name === "description" || meta.property === "og:description" || meta.property === "og:title") {
      return { ...meta, content: `${label} | ${meta.content}` };
    }
    return meta;
  }) };
}

/** Search and share details for one download: its own title, summary and picture. */
export function downloadItemHead(
  matches: Parameters<typeof pageHead>[0],
  item: { title: string; category: string; detail: string; description: string; thumbnailUrl: string | null } | undefined,
) {
  const head = pageHead(matches, "downloads");
  if (!item) return { meta: [...head.meta, { name: "robots", content: "noindex" }] };
  const label = downloadCategories.find((category) => category.id === item.category)?.title ?? "Downloads";
  const title = `${item.title} | ${label} | MonStar`;
  const description = (item.description || item.detail || label).replace(/\s+/g, " ").slice(0, 160);
  return { meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(item.thumbnailUrl ? [{ property: "og:image", content: item.thumbnailUrl }, { name: "twitter:image", content: item.thumbnailUrl }] : []),
  ] };
}
