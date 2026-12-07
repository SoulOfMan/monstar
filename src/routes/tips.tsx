import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { useSite } from "@/lib/site-query";
import { tipGroups } from "@/lib/site-content";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listEntries } from "@/lib/content.functions";

const entriesQuery = queryOptions({ queryKey: ["entries", "tip"], queryFn: () => listEntries({ data: { kind: "tip" } }) });

export const Route = createFileRoute("/tips")({
  loader: ({ context }) => context.queryClient.ensureQueryData(entriesQuery),
  head: () => ({
    meta: [
      { title: "Music, Recording, Creating & Networking Tips | MonStar" },
      { name: "description", content: "Practical tips for artists and producers on making music, recording, staying creative and building a network." },
      { property: "og:title", content: "Music, Recording, Creating & Networking Tips | MonStar" },
      { property: "og:description", content: "Practical tips for artists and producers on making music, recording, staying creative and building a network." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tips,
});

function Tips() {
  const { text } = useSite();
  const { data: tips } = useSuspenseQuery(entriesQuery);
  return (
    <PageShell
      eyebrow="Learn"
      title="Tips"
      intro={text("tips_intro")}
    >
      <nav aria-label="Tip topics" className="mx-auto flex max-w-6xl flex-wrap gap-3 px-6 md:px-12">
        {tipGroups.map((g) => (
          <a
            key={g.id}
            href={`#${g.id}`}
            className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary"
          >
            {g.title}
          </a>
        ))}
      </nav>
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-12">
        {tipGroups.map((g) => (
          <section
            key={g.id}
            id={g.id}
            className="grid scroll-mt-8 gap-8 border-t border-border py-12 md:grid-cols-[1fr_1.6fr]"
          >
            <div>
              <h2 className="font-display text-5xl">{g.title}</h2>
              <p className="mt-4 text-muted-foreground">{text(`tips_${g.id}_intro`)}</p>
            </div>
            <ul className="grid gap-8 sm:grid-cols-2">
              {tips.filter((tip) => tip.section === g.id).map((tip) => (
                <li key={tip.id}>
                  <h3 className="text-lg font-medium text-foreground">{tip.title}</h3>
                  <p className="mt-2 text-muted-foreground">{tip.body}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
