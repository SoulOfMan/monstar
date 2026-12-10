import { createFileRoute } from "@tanstack/react-router";
import { DownloadsPage } from "@/components/site/downloads-page";
import { downloadPageHead, downloadsQuery } from "@/lib/download-pages";

export const Route = createFileRoute("/downloads_/presets")({
  loader: ({ context }) => context.queryClient.ensureQueryData(downloadsQuery),
  head: ({ matches }) => downloadPageHead(matches, "presets"),
  component: DownloadCategoryPage,
});

function DownloadCategoryPage() {
  return <DownloadsPage category="presets" />;
}
