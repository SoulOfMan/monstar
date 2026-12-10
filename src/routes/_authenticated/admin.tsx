import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { AdminError, AdminFrame, AdminShell } from "@/components/admin/admin-shell";
import { sectionIds, type SectionId } from "@/components/admin/sections";
import { getAdminData } from "@/lib/admin.functions";

const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<SectionId, "overview"> } => {
    const tab = sectionIds.find((name) => name === search["tab"]);
    return tab && tab !== "overview" ? { tab } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({ meta: [
    { title: "Admin | MonStar" },
    { name: "description", content: "Manage MonStar downloads, music and community content." },
    { property: "og:title", content: "Admin | MonStar" },
    { property: "og:description", content: "Manage MonStar downloads, music and community content." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  errorComponent: AdminLoadError,
  notFoundComponent: () => <AdminFrame><p>Not found.</p></AdminFrame>,
  component: Admin,
});

function AdminLoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Drop the failed result first, or the retry would be handed the same error again.
  const retry = () => { queryClient.removeQueries({ queryKey: ["admin"] }); void router.invalidate().then(reset); };
  return <AdminError error={error} onRetry={retry} />;
}

function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const { tab } = Route.useSearch();

  if (!data.allowed) {
    return (
      <AdminFrame email={data.email}>
        <h1 className="text-3xl font-semibold">No admin access</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          {data.email || "This account"} is signed in but is not the site admin. Sign out and use the admin email instead.
        </p>
      </AdminFrame>
    );
  }
  return <AdminShell data={data} current={tab ?? "overview"} />;
}
