import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { DownloadDetailsPage, DownloadMissing } from "@/components/site/download-details";
import { downloadItemHead, downloadQuery } from "@/lib/download-pages";

export const Route = createFileRoute("/downloads_/item/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(downloadQuery(params.id)),
  head: ({ matches, loaderData }) => downloadItemHead(matches, loaderData),
  errorComponent: ({ error }: ErrorComponentProps) => <p role="alert" className="p-12 text-muted-foreground">{error instanceof Error ? error.message : ""}</p>,
  notFoundComponent: DownloadMissing,
  component: DownloadItemRoute,
});

function DownloadItemRoute() {
  const { id } = Route.useParams();
  return <DownloadDetailsPage id={id} />;
}
