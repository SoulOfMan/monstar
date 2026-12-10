import { createFileRoute, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { DownloadDetailsPage, DownloadMissing } from "@/components/site/download-details";
import { downloadItemHead, downloadQuery } from "@/lib/download-pages";

export const Route = createFileRoute("/downloads_/item/$slug")({
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(downloadQuery(params.slug));
    // Older links used the item's id; send them to the address with its name.
    if (item.slug !== params.slug) throw redirect({ to: "/downloads/item/$slug", params: { slug: item.slug }, statusCode: 301 });
    return item;
  },
  head: ({ matches, loaderData }) => downloadItemHead(matches, loaderData),
  errorComponent: ({ error }: ErrorComponentProps) => <p role="alert" className="p-12 text-muted-foreground">{error instanceof Error ? error.message : ""}</p>,
  notFoundComponent: DownloadMissing,
  component: DownloadItemRoute,
});

function DownloadItemRoute() {
  const { slug } = Route.useParams();
  return <DownloadDetailsPage slug={slug} />;
}
