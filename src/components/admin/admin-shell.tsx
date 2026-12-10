import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SiteBrand } from "@/components/site/site-nav";
import { useAdminLight } from "@/hooks/use-admin-light";
import { supabase } from "@/integrations/supabase/client";
import { launchGroups, seoGroups, settingsGroups, type EntryKind } from "@/lib/admin-schema";
import { AdminNav } from "./admin-nav";
import { DownloadsPanel } from "./downloads-panel";
import { EntriesPanel } from "./entries-panel";
import { HealthPanel } from "./health-panel";
import { HeroMusicPanel } from "./hero-music-panel";
import { MixesPanel } from "./mixes-panel";
import { OverviewPanel } from "./overview-panel";
import { PinsPanel } from "./pins-panel";
import { adminSections, type SectionCounts, type SectionId } from "./sections";
import { SettingsPanel } from "./settings-panel";
import type { AdminData } from "./shared";
import { SignupsPanel } from "./signups-panel";

type MenuState = { current: SectionId; counts: SectionCounts };

export function AdminFrame({ email, menu, children }: { email?: string; menu?: MenuState; children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useAdminLight();
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="admin-light min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {menu && (
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="shrink-0 lg:hidden"><Menu /> Sections</Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(19rem,88vw)] overflow-y-auto bg-background p-4 text-foreground">
                <SheetHeader className="px-3 pb-4 text-left"><SheetTitle>Admin sections</SheetTitle></SheetHeader>
                <AdminNav current={menu.current} counts={menu.counts} onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
          )}
          <SiteBrand />
          <span className="hidden text-xs uppercase tracking-[0.3em] text-muted-foreground sm:inline">Admin</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {email && <span className="hidden text-muted-foreground xl:inline">{email}</span>}
          <Link to="/" target="_blank" className="hidden items-center gap-1.5 text-muted-foreground hover:text-foreground sm:inline-flex">View site <ExternalLink className="size-3.5" aria-hidden="true" /></Link>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </header>
      <div className={menu ? "lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]" : ""}>
        {menu && (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] overflow-y-auto border-r border-border p-4 lg:block">
            <AdminNav current={menu.current} counts={menu.counts} />
          </aside>
        )}
        <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}

/** Shown when the admin area fails to open: says whether signing in again or retrying is the fix, and keeps the reason visible. */
export function AdminError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const reason = error instanceof Error ? error.message : String(error);
  const expired = reason.includes("Unauthorized");
  const signInAgain = async () => {
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <AdminFrame>
      <div role="alert" className="max-w-xl">
        <h1 className="text-2xl font-semibold">{expired ? "Please sign in again" : "The admin area could not load"}</h1>
        <p className="mt-3 text-muted-foreground">
          {expired ? "Your sign-in could not be confirmed, so nothing was loaded. Signing in again usually fixes this." : "Something went wrong while loading your content. Try again; if it keeps happening, send the line below to whoever looks after the site."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {expired ? <Button onClick={() => void signInAgain()}>Sign in again</Button> : <Button onClick={onRetry}>Try again</Button>}
          {expired && <Button variant="outline" onClick={onRetry}>Try again</Button>}
        </div>
        <p className="mt-6 break-words rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">Details: {reason}</p>
      </div>
    </AdminFrame>
  );
}

function sectionCounts(data: AdminData): SectionCounts {
  const entries = (kind: EntryKind) => data.entries.filter((entry) => entry.kind === kind).length;
  return {
    downloads: data.downloads.length, tutorials: entries("tutorial"), tips: entries("tip"), motivation: entries("motivation"),
    techniques: entries("technique"), mixes: data.mixes.length, explore: entries("explore"), testimonials: entries("testimonial"),
    credits: entries("credit"), releases: entries("release"), links: entries("social"), community: data.signupTotal, fans: data.pins.reduce((sum, pin) => sum + pin.count, 0),
  };
}

function Panel({ id, data, counts }: { id: SectionId; data: AdminData; counts: SectionCounts }) {
  switch (id) {
    case "overview": return <OverviewPanel data={data} counts={counts} />;
    case "downloads": return <DownloadsPanel downloads={data.downloads} />;
    case "tutorials": return <EntriesPanel kind="tutorial" entries={data.entries} />;
    case "tips": return <EntriesPanel kind="tip" entries={data.entries} />;
    case "motivation": return <EntriesPanel kind="motivation" entries={data.entries} />;
    case "techniques": return <EntriesPanel kind="technique" entries={data.entries} />;
    case "mixes": return <MixesPanel mixes={data.mixes} />;
    case "music": return <HeroMusicPanel settings={data.settings} />;
    case "explore": return <EntriesPanel kind="explore" entries={data.entries} />;
    case "testimonials": return <EntriesPanel kind="testimonial" entries={data.entries} />;
    case "credits": return <EntriesPanel kind="credit" entries={data.entries} />;
    case "releases": return <EntriesPanel kind="release" entries={data.entries} />;
    case "links": return <EntriesPanel kind="social" entries={data.entries} />;
    case "launch": return <SettingsPanel settings={data.settings} groups={launchGroups} intro="Hold visitors at a countdown page with your logo until launch day. Switch it on, pick the date and save; the site opens by itself when the countdown ends. While you are signed in here, you can still open the full site from the countdown page." saveLabel="Save coming soon" />;
    case "text": return <SettingsPanel settings={data.settings} groups={settingsGroups} intro="The wording on every page. Pick a part of the site, change any box and save; an empty box hides that line." saveLabel="Save site text" />;
    case "seo": return <SettingsPanel settings={data.settings} groups={seoGroups} intro="How each page appears in Google and when a link is shared. Clear, specific wording helps the right people find you." saveLabel="Save SEO" />;
    case "community": return <SignupsPanel signups={data.signups} total={data.signupTotal} />;
    case "fans": return <PinsPanel pins={data.pins} />;
    case "check": return <HealthPanel />;
  }
}

/** The signed-in admin: menu, section heading and the screen for the chosen section. */
export function AdminShell({ data, current }: { data: AdminData; current: SectionId }) {
  const section = adminSections.find((item) => item.id === current) ?? adminSections[0];
  const counts = sectionCounts(data);
  return (
    <AdminFrame email={data.email} menu={{ current, counts }}>
      <div className="mb-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          {section.group && <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{section.group}</p>}
          <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">{section.label}</h1>
        </div>
        {"site" in section && (
          <Link to={section.site.to} {...("hash" in section.site ? { hash: section.site.hash } : {})} target="_blank"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            See it on the site <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      {/* Keyed so a search typed in one section never carries over to the next. */}
      <Panel key={current} id={current} data={data} counts={counts} />
    </AdminFrame>
  );
}
