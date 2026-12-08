import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { BeforeAfterPlayer } from "@/components/site/before-after-player";
import { PageShell } from "@/components/site/page-shell";
import { listEntries, listMixes } from "@/lib/content.functions";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";

const techniquesQuery = queryOptions({ queryKey: ["entries", "technique"], queryFn: () => listEntries({ data: { kind: "technique" } }) });
const mixesQuery = queryOptions({ queryKey: ["mixes"], queryFn: () => listMixes() });

export const Route = createFileRoute("/mixing-mastering")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(techniquesQuery), context.queryClient.ensureQueryData(mixesQuery)]),
  head: ({ matches }) => pageHead(matches, "mixing"),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p role="alert" className="p-12 text-muted-foreground">{error instanceof Error ? error.message : "This page is temporarily unavailable."}</p>
  ),
  notFoundComponent: () => <p className="p-12 text-muted-foreground">Not found.</p>,
  component: MixingMastering,
});

function MixingMastering() {
  const { text } = useSite();
  const { data: techniques } = useSuspenseQuery(techniquesQuery);
  const { data: mixes } = useSuspenseQuery(mixesQuery);
  const email = text("contact_email");
  return (
    <PageShell eyebrow={text("mixing_eyebrow")} title={text("mixing_title")} intro={text("mixing_intro")}>
      <section id="before-after" aria-labelledby="before-after-heading" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 md:px-12">
          <h2 id="before-after-heading" className="font-display text-5xl md:text-6xl">{text("mixing_compare_heading")}</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{text("mixing_compare_intro")}</p>
          {mixes.length === 0 ? (
            <p className="mt-10 text-muted-foreground">{text("mixing_compare_empty")}</p>
          ) : (
            <div className="mt-10 grid gap-6">
              {mixes.map((mix) => (
                <BeforeAfterPlayer key={mix.id} title={mix.title} detail={mix.detail} beforeUrl={mix.beforeUrl} afterUrl={mix.afterUrl}
                  beforeLabel={text("mixing_before_label")} afterLabel={text("mixing_after_label")} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="techniques" aria-labelledby="techniques-heading" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 md:px-12">
          <h2 id="techniques-heading" className="font-display text-5xl md:text-6xl">{text("mixing_techniques_heading")}</h2>
          {techniques.length === 0 ? (
            <p className="mt-10 text-muted-foreground">{text("mixing_techniques_empty")}</p>
          ) : (
            <ol className="mt-10 border-t border-border">
              {techniques.map((technique, index) => (
                <li key={technique.id} className="grid gap-4 border-b border-border py-10 md:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-10">
                  <p className="font-display text-5xl text-muted-foreground">{String(index + 1).padStart(2, "0")}</p>
                  <div className="min-w-0">
                    {technique.label && <p className="mb-2 text-xs uppercase tracking-[0.3em] text-primary">{technique.label}</p>}
                    <h3 className="font-display text-3xl md:text-4xl">{technique.title}</h3>
                    {technique.body && <p className="mt-4 text-muted-foreground">{technique.body}</p>}
                  </div>
                  {technique.steps.length > 0 && (
                    <ol className="min-w-0 space-y-3 text-muted-foreground">
                      {technique.steps.map((step, n) => (
                        <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                          <span className="tabular-nums text-foreground">{n + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-border px-6 py-28 text-center md:px-12">
        <div className="absolute inset-0 bg-contact-glow" />
        <div className="relative mx-auto max-w-3xl">
          <h2 className="font-display text-5xl md:text-7xl">{text("mixing_cta_heading")}</h2>
          <p className="mt-6 text-lg text-muted-foreground">{text("mixing_cta_text")}</p>
          {email && text("mixing_cta_button") && (
            <a href={`mailto:${email}`} className="mt-10 inline-block rounded-full bg-primary px-10 py-4 text-lg font-medium text-primary-foreground transition-transform hover:scale-105">
              {text("mixing_cta_button")}
            </a>
          )}
        </div>
      </section>
    </PageShell>
  );
}
