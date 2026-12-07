import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { tutorials } from "@/lib/site-content";

export const Route = createFileRoute("/tutorials")({
  head: () => ({
    meta: [
      { title: "Music Production Tutorials | MonStar" },
      { name: "description", content: "Step-by-step tutorials on drum grooves, recording vocals at home and preparing a mix for mastering." },
      { property: "og:title", content: "Music Production Tutorials | MonStar" },
      { property: "og:description", content: "Step-by-step tutorials on drum grooves, recording vocals at home and preparing a mix for mastering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tutorials,
});

function Tutorials() {
  return (
    <PageShell
      eyebrow="Learn"
      title="Tutorials"
      intro="Short, step-by-step walkthroughs you can follow in one session."
    >
      <div className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 md:grid-cols-3 md:px-12">
        {tutorials.map((t, i) => (
          <article key={t.title} className="rounded-lg border border-border bg-card p-8">
            <p className="text-sm text-primary">
              {String(i + 1).padStart(2, "0")} · {t.level}
            </p>
            <h2 className="font-display mt-4 text-3xl">{t.title}</h2>
            <ol className="mt-6 space-y-3 text-muted-foreground">
              {t.steps.map((s, n) => (
                <li key={s} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="tabular-nums text-foreground">{n + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
