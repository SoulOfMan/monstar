import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Heart } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/page-shell";
import { useSite } from "@/lib/site-query";
import { downloadCategories } from "@/lib/site-content";
import { useSuspenseQuery } from "@tanstack/react-query";
import { downloadsQuery, downloadsForCategory, type DownloadCategory } from "@/lib/download-pages";
import { useCaptcha } from "@/lib/captcha-client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DownloadGate } from "@/components/site/download-gate";
import { DownloadThumbnail } from "@/components/site/download-details";

export function DownloadsPage({ category }: { category?: DownloadCategory }) {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const { data: resources } = useSuspenseQuery(downloadsQuery);
  const active = downloadCategories.find(item => item.id === category);
  const categories = downloadCategories.filter(item => !category || item.id === category).map(item => ({ ...item, items: downloadsForCategory(resources, item.id) }));
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <PageShell
      eyebrow={active?.audience ?? "Free downloads"}
      title={active?.title ?? "Downloads"}
      intro={text(active ? `downloads_${active.id}_description` : "downloads_intro")}
    >
      <nav aria-label="Download categories" className="mx-auto flex max-w-6xl flex-wrap gap-3 px-6 md:px-12">
        {active && <Button asChild variant="outline" className="h-11 rounded-full px-5"><Link to="/downloads">Downloads</Link></Button>}
        {downloadCategories.map((c) => (
          <Button key={c.id} asChild variant={category === c.id ? "default" : "outline"} className="h-11 rounded-full px-5">
            <Link to={c.to} aria-current={category === c.id ? "page" : undefined}>{c.title}</Link>
          </Button>
        ))}
      </nav>
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-12">
        {categories.map((c) => (
          <section
            key={c.id}
            id={c.id}
            className={active ? "grid scroll-mt-8 gap-6 border-t border-border py-12 md:grid-cols-[1fr_1.4fr]" : "scroll-mt-8 border-t border-border"}
          >
            {!active ? (
              <Link to={c.to} className="group flex items-center justify-between gap-6 py-10 text-foreground transition-colors hover:text-primary">
                <div className="min-w-0">
                  <p className="text-sm text-primary">{c.audience}</p>
                  <h2 className="font-display mt-2 text-5xl">{c.title}</h2>
                  <p className="mt-3 text-muted-foreground">{text(`downloads_${c.id}_description`)}</p>
                </div>
                <ArrowUpRight className="size-8 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </Link>
            ) : (
              <div>
                <p className="text-sm text-primary">{c.audience}</p>
                <h2 className="font-display mt-3 text-5xl">{c.title}</h2>
                <p className="mt-4 text-muted-foreground">{text(`downloads_${c.id}_description`)}</p>
              </div>
            )}
            {!active ? null : c.items.length === 0 ? (
              <div className="self-center rounded-lg border border-dashed border-border p-8 text-muted-foreground">
                <p>Coming soon — the first {c.title.toLowerCase()} are on the way.</p>
                <Link to="/join" className="mt-3 inline-block text-primary hover:underline">
                  Join the list →
                </Link>
              </div>
            ) : (
              <ul>
                {c.items.map((item) => (
                  <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b border-border py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                    <Link to="/downloads/item/$id" params={{ id: item.id }} aria-label={`${text("downloads_item_view")}: ${item.title}`} className="shrink-0">
                      <DownloadThumbnail url={item.thumbnailUrl} title="" className="size-16 sm:size-20" />
                    </Link>
                    <div className="min-w-0">
                      <Link to="/downloads/item/$id" params={{ id: item.id }} className="block truncate text-lg text-foreground transition-colors hover:text-primary">{item.title}</Link>
                      <p className="truncate text-sm text-muted-foreground">{item.detail}</p>
                      <Link to="/downloads/item/$id" params={{ id: item.id }} className="mt-1 inline-block text-sm text-primary hover:underline">{text("downloads_item_view")}</Link>
                    </div>
                    <Button
                      onClick={() => setSelected(item.id)}
                      className="col-span-2 h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground sm:col-span-1 sm:shrink-0"
                    >
                      {text("downloads_item_button")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {resources.filter(item => item.id === selected).map(item => <DownloadGate key={item.id} resource={item} onCancel={() => setSelected(null)} />)}
      {text("donate_button") && (
        <section aria-labelledby="donate-heading" className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
          <div className="grid gap-6 rounded-lg border border-border bg-card p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
            <div className="min-w-0">
              <h2 id="donate-heading" className="font-display text-4xl md:text-5xl">{text("donate_heading")}</h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">{text("donate_text")}</p>
            </div>
            {/^https?:\/\//i.test(text("donate_url")) ? (
              <Button asChild size="lg" className="h-12 rounded-full"><a href={text("donate_url")} target="_blank" rel="noopener"><Heart /> {text("donate_button")}</a></Button>
            ) : (
              <Button size="lg" className="h-12 rounded-full" onClick={() => toast(text("donate_soon"), { position: "top-center" })}><Heart /> {text("donate_button")}</Button>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
