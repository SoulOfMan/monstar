import { Link } from "@tanstack/react-router";
import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import { adminSections, sectionSearch, type SectionCounts, type SectionId } from "./sections";
import { plural, type AdminData } from "./shared";

const entryTabs = [
  ["tutorial", "tutorials", "tutorial"], ["tip", "tips", "tip"], ["motivation", "motivation", "quote"], ["technique", "techniques", "technique"],
  ["explore", "explore", "Explore tile"], ["testimonial", "testimonials", "testimonial"], ["credit", "credits", "credit"], ["release", "releases", "release"], ["social", "links", "link"],
] as const;

/** Things that stop content reaching visitors. Each one names the screen that fixes it. */
export function attentionItems(data: Pick<AdminData, "downloads" | "mixes" | "entries"> & { privateKeyMissing?: boolean; emailKeyMissing?: boolean }) {
  const items: { tab: SectionId; text: string }[] = [];
  if (data.privateKeyMissing) items.push({ tab: "downloads", text: "This copy of the site was not given its private database key (SUPABASE_SERVICE_ROLE_KEY), so joining, file uploads, visitor download links, new fan map pins and saved human scores will not work here until it is added to the hosting settings." });
  if (data.emailKeyMissing) items.push({ tab: "text", text: "This copy of the site was not given its email key (RESEND_API_KEY), so nobody can join here (the confirmation code cannot be emailed) and welcome emails, download emails and new-member notices are not sent until it is added to the hosting settings." });
  const are = (count: number) => (count === 1 ? "is" : "are");
  const noFile = data.downloads.filter((item) => !item.fileName).length;
  const readyHidden = data.downloads.filter((item) => item.fileName && !item.published).length;
  const halfMix = data.mixes.filter((mix) => !mix.beforeName || !mix.afterName).length;
  const hiddenMix = data.mixes.filter((mix) => mix.beforeName && mix.afterName && !mix.published).length;
  if (noFile) items.push({ tab: "downloads", text: `${plural(noFile, "download has", "downloads have")} no file yet, so visitors cannot get ${noFile === 1 ? "it" : "them"}.` });
  if (readyHidden) items.push({ tab: "downloads", text: `${plural(readyHidden, "download")} ${are(readyHidden)} ready but hidden from the site.` });
  if (halfMix) items.push({ tab: "mixes", text: `${plural(halfMix, "before & after track is", "before & after tracks are")} missing a file.` });
  if (hiddenMix) items.push({ tab: "mixes", text: `${plural(hiddenMix, "before & after track")} ${are(hiddenMix)} ready but hidden from the site.` });
  for (const [kind, tab, noun] of entryTabs) {
    const hidden = data.entries.filter((entry) => entry.kind === kind && !entry.published).length;
    if (hidden) items.push({ tab, text: `${plural(hidden, noun)} ${are(hidden)} hidden from the site.` });
  }
  return items;
}

export function OverviewPanel({ data, counts }: { data: AdminData; counts: SectionCounts }) {
  const live = data.downloads.filter((item) => item.published).length;
  const fans = data.pins.reduce((sum, pin) => sum + pin.count, 0);
  const stats: { label: string; value: string; note: string; tab: SectionId }[] = [
    { label: "Downloads on site", value: String(live), note: `of ${data.downloads.length} added`, tab: "downloads" },
    { label: "Files downloaded", value: String(data.downloads.reduce((sum, item) => sum + item.downloadCount, 0)), note: "by visitors", tab: "downloads" },
    { label: "Community members", value: String(data.signupTotal), note: "joined so far", tab: "community" },
    { label: "Fans on the map", value: String(fans), note: `in ${plural(data.pins.length, "place")}`, tab: "fans" },
  ];
  const attention = attentionItems(data);
  const empty = adminSections.filter((section) => counts[section.id] === 0 && section.id !== "community" && section.id !== "fans");
  const cardLink = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-accent";

  return (
    <div className="grid gap-8">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link to="/admin" search={sectionSearch(stat.tab)} className="block h-full rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/40">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.note}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="attention-heading" className="rounded-lg border border-border bg-card p-5">
          <h2 id="attention-heading" className="text-lg font-semibold text-foreground">Needs your attention</h2>
          {attention.length === 0 && empty.length === 0 ? (
            <p className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-sm text-muted-foreground"><CircleCheck className="size-4" aria-hidden="true" /> Nothing to fix. Everything you have added is on the site.</p>
          ) : (
            <ul className="-mx-3 mt-3 grid gap-0.5">
              {attention.map((item) => (
                <li key={item.text}>
                  <Link to="/admin" search={sectionSearch(item.tab)} className={cardLink}>
                    <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-2"><CircleAlert className="mt-0.5 size-4 text-destructive" aria-hidden="true" />{item.text}</span>
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
              {empty.map((section) => (
                <li key={section.id}>
                  <Link to="/admin" search={sectionSearch(section.id)} className={cardLink}>
                    <span className="min-w-0 text-muted-foreground"><span className="text-foreground">{section.label}</span> is empty. Add the first one.</span>
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="latest-heading" className="rounded-lg border border-border bg-card p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
            <h2 id="latest-heading" className="text-lg font-semibold text-foreground">Latest to join</h2>
            <Link to="/admin" search={sectionSearch("community")} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">See everyone</Link>
          </div>
          {data.signups.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nobody has joined yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.signups.slice(0, 5).map((person) => (
                <li key={person.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{person.name}</p>
                    <p className="truncate text-muted-foreground">{[person.audience, person.country].filter(Boolean).join(" · ") || person.email}</p>
                  </div>
                  <p className="tabular-nums text-muted-foreground">{person.created_at.slice(0, 10)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
