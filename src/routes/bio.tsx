import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { FallbackImage } from "@/components/site/fallback-image";

export const Route = createFileRoute("/bio")({
  head: ({ matches }) => pageHead(matches, "bio"),
  component: Bio,
});

function Bio() {
  const { text, credits } = useSite();
  // Photos show only once at least one artist has one, so the rows always line up.
  const withPhotos = credits.some((credit) => credit.image);
  return (
    <PageShell
      eyebrow="Bio"
      title={text("bio_title")}
      intro={text("bio_intro")}
    >
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <p className="max-w-3xl border-t border-border pt-12 text-2xl leading-relaxed text-foreground">
          {text("bio_lead")}
        </p>
        <h2 className="mt-16 text-sm uppercase tracking-[0.35em] text-primary">Credits</h2>
        <ul className="mt-6 grid lg:grid-cols-2">
          {credits.map((credit, i) => (
            <li key={credit.name} className="flex items-center gap-5 border-t border-border py-5 sm:py-6 lg:odd:pr-8 lg:even:pl-8">
              <span className="text-sm tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              {withPhotos && (
                <FallbackImage
                  src={credit.image}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                  className="size-14 shrink-0 rounded-full bg-muted object-cover md:size-16"
                  fallback={<span aria-hidden="true" className="font-display grid size-14 shrink-0 place-items-center rounded-full bg-muted text-2xl text-muted-foreground md:size-16">{credit.name.charAt(0)}</span>}
                />
              )}
              {credit.link ? (
                <a href={credit.link} target="_blank" rel="noopener" aria-label={`${credit.name} on Spotify`} className="font-display flex min-h-11 min-w-0 items-center truncate text-4xl transition-colors hover:text-primary md:text-5xl">{credit.name}</a>
              ) : (
                <span className="font-display min-w-0 truncate text-4xl md:text-5xl">{credit.name}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
