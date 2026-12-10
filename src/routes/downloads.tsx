import { createFileRoute } from "@tanstack/react-router";
import { DownloadsPage } from "@/components/site/downloads-page";
import { downloadsQuery } from "@/lib/download-pages";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/downloads")({
  loader: ({ context }) => context.queryClient.ensureQueryData(downloadsQuery),
  head: ({ matches }) => pageHead(matches, "downloads"),
  component: DownloadsPage,
});
