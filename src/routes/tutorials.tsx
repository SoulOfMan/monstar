import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { useSite } from "@/lib/site-query";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listEntries } from "@/lib/content.functions";

const entriesQuery = queryOptions({ queryKey: ["entries", "tutorial"], queryFn: () => listEntries({ data: { kind: "tutorial" } }) });

export const Route = createFileRoute("/tutorials")({
  loader: ({ context }) => context.queryClient.ensureQueryData(entriesQuery),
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
  const { text } = useSite();
  const { data: tutorials } = useSuspenseQuery(entriesQuery);
  return (
    <PageShell
      eyebrow="Learn"
      title="Tutorials"
      intro={text("tutorials_intro")}
    >
      <div className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 md:grid-cols-3 md:px-12">
        {tutorials.length === 0 && <p className="text-muted-foreground">New tutorials are on the way.</p>}
        {tutorials.map((t, i) => (
          <article key={t.id} className="rounded-lg border border-border bg-card p-8">
            <p className="text-sm text-primary">
              {String(i + 1).padStart(2, "0")}{t.label ? ` · ${t.label}` : ""}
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
            {t.link && (
              <a href={t.link} target="_blank" rel="noreferrer" className="mt-6 inline-block text-primary hover:underline">
                Watch the video →
              </a>
            )}
          </article>
        ))}
      </div>
    </PageShell>
  );
}
