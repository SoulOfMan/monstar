import { queryOptions } from "@tanstack/react-query";
import { listDownloads } from "./community.functions";
import { downloadCategories } from "./site-content";
import { pageHead } from "./seo";

export type DownloadCategory = (typeof downloadCategories)[number]["id"];
export const downloadsQuery = queryOptions({ queryKey: ["downloads"], queryFn: () => listDownloads() });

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