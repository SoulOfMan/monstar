import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { credits } from "@/lib/site-content";

export const Route = createFileRoute("/bio")({
  head: () => ({
    meta: [
      { title: "Bio — MonStar, Afrobeats Artist, Producer & Engineer" },
      { name: "description", content: "MonStar is an independent Afrobeats artist, producer and mix and master engineer with credits including Fireboy DML, Davido and Wande Coal." },
      { property: "og:title", content: "Bio — MonStar, Afrobeats Artist, Producer & Engineer" },
      { property: "og:description", content: "MonStar is an independent Afrobeats artist, producer and mix and master engineer with credits including Fireboy DML, Davido and Wande Coal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Bio,
});

function Bio() {
  return (
    <PageShell
      eyebrow="Bio"
      title="MonStar"
      intro="Independent Afrobeats artist, producer, and mix and master engineer."
    >
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <p className="max-w-3xl border-t border-border pt-12 text-2xl leading-relaxed text-foreground">
          His production and recording credits span well-known Nigerian acts.
        </p>
        <h2 className="mt-16 text-sm uppercase tracking-[0.35em] text-primary">Credits</h2>
        <ul className="mt-6 grid md:grid-cols-2">
          {credits.map((a, i) => (
            <li key={a} className="flex items-baseline gap-5 border-t border-border py-6 md:odd:pr-8 md:even:pl-8">
              <span className="text-sm tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display truncate text-4xl md:text-5xl">{a}</span>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
