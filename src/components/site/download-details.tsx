import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DownloadGate } from "@/components/site/download-gate";
import { PageShell } from "@/components/site/page-shell";
import { useCaptcha } from "@/lib/captcha-client";
import { downloadQuery } from "@/lib/download-pages";
import { downloadCategories } from "@/lib/site-content";
import { useSite } from "@/lib/site-query";
import { FallbackImage } from "@/components/site/fallback-image";
import { Donation } from "@/components/site/donation";
import { PreviewPlayer } from "@/components/site/preview-player";
import { DownloadRating } from "@/components/site/download-rating";

/** The picture for a download, or a neutral tile when the owner has not added one. */
export function DownloadThumbnail({ url, title, className = "", eager = false }: { url: string | null; title: string; className?: string; eager?: boolean }) {
  return (
    <div className={`aspect-square overflow-hidden rounded-lg border border-border bg-card ${className}`}>
      {url ? (
        <FallbackImage src={url} alt={title} width={800} height={800} className="size-full object-cover"
          {...(eager ? { fetchPriority: "high" as const, loading: "eager" as const } : {})}
          fallback={<div className="flex size-full items-center justify-center text-muted-foreground" aria-hidden="true"><Music className="size-1/3" strokeWidth={1} /></div>} />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground" aria-hidden="true"><Music className="size-1/3" strokeWidth={1} /></div>
      )}
    </div>
  );
}

export function DownloadDetailsPage({ slug }: { slug: string }) {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const { data: item } = useSuspenseQuery(downloadQuery(slug));
  const [open, setOpen] = useState(false);
  const category = downloadCategories.find((entry) => entry.id === item.category);
  return (
    <PageShell eyebrow={category?.title ?? ""} title={item.title} intro={item.detail}>
      <div className="mx-auto grid max-w-6xl gap-10 px-6 pb-24 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-14 md:px-12">
        <DownloadThumbnail url={item.thumbnailUrl} title={item.title} eager className="w-full max-w-md md:max-w-none" />
        <div className="min-w-0">
          {item.description && (
            <section aria-labelledby="download-about">
              <h2 id="download-about" className="text-sm uppercase tracking-[0.3em] text-primary">{text("downloads_item_about")}</h2>
              <p className="mt-4 whitespace-pre-line break-words text-lg text-foreground/85">{item.description}</p>
            </section>
          )}
          {item.previewUrl && (
            <section aria-labelledby="download-preview" className={item.description ? "mt-10" : ""}>
              <h2 id="download-preview" className="text-sm uppercase tracking-[0.3em] text-primary">{text("downloads_item_preview")}</h2>
              <PreviewPlayer url={item.previewUrl} title={item.title} />
            </section>
          )}
          <div className={item.description || item.previewUrl ? "mt-10 border-t border-border pt-8" : ""}>
            {open ? (
              <DownloadGate resource={item} onCancel={() => setOpen(false)} />
            ) : (
              <>
                <Button size="lg" className="rounded-full" onClick={() => setOpen(true)}><Download /> {text("downloads_item_button")}</Button>
                <p className="mt-4 text-sm text-muted-foreground">{text("downloads_item_member")}</p>
              </>
            )}
          </div>
          <DownloadRating key={item.id} resource={item} />
          {category && (
            <Link to={category.to} className="mt-10 inline-flex items-center gap-2 text-primary hover:underline">
              <ArrowLeft className="size-4" /> {text("downloads_item_back")} {category.title}
            </Link>
          )}
        </div>
      </div>
      <Donation />
    </PageShell>
  );
}

export function DownloadMissing() {
  const { text } = useSite();
  return (
    <PageShell eyebrow="" title="Downloads" intro={text("downloads_item_missing")}>
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <Link to="/downloads" className="inline-flex items-center gap-2 text-primary hover:underline"><ArrowLeft className="size-4" /> Downloads</Link>
      </div>
    </PageShell>
  );
}
