import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";

export const Route = createFileRoute("/bio")({
  head: ({ matches }) => pageHead(matches, "bio"),
  component: Bio,
});

function Bio() {
  const { text, credits } = useSite();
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
