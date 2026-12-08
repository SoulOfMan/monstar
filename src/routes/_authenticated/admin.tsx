import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AdminFrame, AdminShell } from "@/components/admin/admin-shell";
import { sectionIds, type SectionId } from "@/components/admin/sections";
import { getAdminData } from "@/lib/admin.functions";

const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<SectionId, "overview"> } => {
    const tab = sectionIds.find((name) => name === search["tab"]);
    return tab && tab !== "overview" ? { tab } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({ meta: [{ title: "Admin | MonStar" }, { name: "robots", content: "noindex, nofollow" }] }),
  errorComponent: () => (
    <AdminFrame><p role="alert" className="text-muted-foreground">The admin area could not load. Refresh the page to try again.</p></AdminFrame>
  ),
  notFoundComponent: () => <AdminFrame><p>Not found.</p></AdminFrame>,
  component: Admin,
});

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
