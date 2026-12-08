import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DownloadsPanel } from "@/components/admin/downloads-panel";
import { EntriesPanel } from "@/components/admin/entries-panel";
import { MixesPanel } from "@/components/admin/mixes-panel";
import { PinsPanel } from "@/components/admin/pins-panel";
import { SettingsPanel } from "@/components/admin/settings-panel";
import { SignupsPanel } from "@/components/admin/signups-panel";
import { SiteBrand } from "@/components/site/site-nav";
import { useAdminLight } from "@/hooks/use-admin-light";
import { supabase } from "@/integrations/supabase/client";
import { getAdminData } from "@/lib/admin.functions";
import { seoGroups, settingsGroups } from "@/lib/admin-schema";

const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });
const tabs = ["downloads", "tutorials", "tips", "techniques", "mixes", "motivation", "testimonials", "explore", "credits", "links", "text", "seo", "fans", "community"] as const;
type Tab = (typeof tabs)[number];

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = tabs.find((name) => name === search["tab"]);
    return tab ? { tab } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({ meta: [{ title: "Admin | MonStar" }, { name: "robots", content: "noindex, nofollow" }] }),
  errorComponent: () => (
    <AdminFrame><p role="alert" className="text-muted-foreground">The admin area could not load. Refresh the page to try again.</p></AdminFrame>
  ),
  notFoundComponent: () => <AdminFrame><p>Not found.</p></AdminFrame>,
  component: Admin,
});

function AdminFrame({ email, children }: { email?: string; children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  useAdminLight();
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="admin-light min-h-screen bg-background text-foreground">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-6 py-5 md:px-12">
        <div className="flex min-w-0 items-center gap-4">
          <SiteBrand />
          <span className="text-xs uppercase tracking-[0.3em] text-primary">Admin</span>
        </div>
        <div className="flex shrink-0 items-center gap-4 text-sm">
          {email && <span className="hidden text-muted-foreground md:inline">{email}</span>}
          <Link to="/" className="text-muted-foreground hover:text-primary">View site</Link>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-12 md:px-12">{children}</main>
    </div>
  );
}

function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();

  if (!data.allowed) {
    return (
      <AdminFrame email={data.email}>
        <h1 className="font-display text-5xl">No admin access</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          {data.email || "This account"} is signed in but is not the site admin. Sign out and use the admin email instead.
        </p>
      </AdminFrame>
    );
  }
  const live = data.downloads.filter((item) => item.published).length;
  return (
    <AdminFrame email={data.email}>
      <h1 className="font-display text-6xl leading-[0.9] md:text-7xl">Manage content</h1>
      <p className="mt-4 text-muted-foreground">
        {data.downloads.length} downloads ({live} on site) · {data.signupTotal} community members
      </p>
      <Tabs
        value={tab ?? "downloads"}
        onValueChange={(next) => { const match = tabs.find((name) => name === next); if (match) void navigate({ to: ".", search: { tab: match } }); }}
        className="mt-10"
      >
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="downloads">Downloads</TabsTrigger>
          <TabsTrigger value="tutorials">Tutorials</TabsTrigger>
          <TabsTrigger value="tips">Tips</TabsTrigger>
          <TabsTrigger value="techniques">Techniques</TabsTrigger>
          <TabsTrigger value="mixes">Before &amp; after</TabsTrigger>
          <TabsTrigger value="motivation">Motivation</TabsTrigger>
          <TabsTrigger value="testimonials">Testimonials</TabsTrigger>
          <TabsTrigger value="explore">Explore</TabsTrigger>
          <TabsTrigger value="credits">Credits</TabsTrigger>
          <TabsTrigger value="links">Streaming &amp; social</TabsTrigger>
          <TabsTrigger value="text">Site text</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
          <TabsTrigger value="fans">Fan map</TabsTrigger>
          <TabsTrigger value="community">Community</TabsTrigger>
        </TabsList>
        <TabsContent value="downloads" className="mt-8"><DownloadsPanel downloads={data.downloads} /></TabsContent>
        <TabsContent value="tutorials" className="mt-8"><EntriesPanel kind="tutorial" entries={data.entries} /></TabsContent>
        <TabsContent value="tips" className="mt-8"><EntriesPanel kind="tip" entries={data.entries} /></TabsContent>
        <TabsContent value="techniques" className="mt-8"><EntriesPanel kind="technique" entries={data.entries} /></TabsContent>
        <TabsContent value="mixes" className="mt-8"><MixesPanel mixes={data.mixes} /></TabsContent>
        <TabsContent value="motivation" className="mt-8"><EntriesPanel kind="motivation" entries={data.entries} /></TabsContent>
        <TabsContent value="testimonials" className="mt-8"><EntriesPanel kind="testimonial" entries={data.entries} /></TabsContent>
        <TabsContent value="explore" className="mt-8"><EntriesPanel kind="explore" entries={data.entries} /></TabsContent>
        <TabsContent value="credits" className="mt-8"><EntriesPanel kind="credit" entries={data.entries} /></TabsContent>
        <TabsContent value="links" className="mt-8"><EntriesPanel kind="social" entries={data.entries} /></TabsContent>
        <TabsContent value="text" className="mt-8"><SettingsPanel settings={data.settings} groups={settingsGroups} intro="The wording on every page. Change any box and save; an empty box hides that line." saveLabel="Save site text" /></TabsContent>
        <TabsContent value="seo" className="mt-8"><SettingsPanel settings={data.settings} groups={seoGroups} intro="How each page appears in Google and when a link is shared. Clear, specific wording helps the right people find you." saveLabel="Save SEO" /></TabsContent>
        <TabsContent value="fans" className="mt-8"><PinsPanel pins={data.pins} /></TabsContent>
        <TabsContent value="community" className="mt-8"><SignupsPanel signups={data.signups} total={data.signupTotal} /></TabsContent>
      </Tabs>
    </AdminFrame>
  );
}
