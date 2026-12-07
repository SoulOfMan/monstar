import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { downloadCategories } from "@/lib/site-content";

export const Route = createFileRoute("/downloads")({
  head: () => ({
    meta: [
      { title: "Free Downloads — Beats, Packs, Samples & Presets | MonStar" },
      { name: "description", content: "Free beats and instrumentals for artists, plus producer packs, samples and presets from MonStar." },
      { property: "og:title", content: "Free Downloads — Beats, Packs, Samples & Presets | MonStar" },
      { property: "og:description", content: "Free beats and instrumentals for artists, plus producer packs, samples and presets from MonStar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Downloads,
});

function Downloads() {
  return (
    <PageShell
      eyebrow="Free downloads"
      title="Downloads"
      intro="Beats and instrumentals for artists. Packs, samples and presets for producers."
    >
      <nav aria-label="Download categories" className="mx-auto flex max-w-6xl flex-wrap gap-3 px-6 md:px-12">
        {downloadCategories.map((c) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary"
          >
            {c.title}
          </a>
        ))}
      </nav>
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-12">
        {downloadCategories.map((c) => (
          <section
            key={c.id}
            id={c.id}
            className="grid scroll-mt-8 gap-6 border-t border-border py-12 md:grid-cols-[1fr_1.4fr]"
          >
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-primary">{c.audience}</p>
              <h2 className="font-display mt-3 text-5xl">{c.title}</h2>
              <p className="mt-4 text-muted-foreground">{c.description}</p>
            </div>
            {c.items.length === 0 ? (
              <div className="self-center rounded-lg border border-dashed border-border p-8 text-muted-foreground">
                <p>Coming soon — the first {c.title.toLowerCase()} are on the way.</p>
                <Link to="/join" className="mt-3 inline-block text-primary hover:underline">
                  Join the list →
                </Link>
              </div>
            ) : (
              <ul>
                {c.items.map((item) => (
                  <li
                    key={item.url}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-lg text-foreground">{item.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{item.detail}</p>
                    </div>
                    <a
                      href={item.url}
                      download
                      className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </PageShell>
  );
}
