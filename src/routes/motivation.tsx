import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listEntries } from "@/lib/content.functions";

const entriesQuery = queryOptions({ queryKey: ["entries", "motivation"], queryFn: () => listEntries({ data: { kind: "motivation" } }) });

export const Route = createFileRoute("/motivation")({
  loader: ({ context }) => context.queryClient.ensureQueryData(entriesQuery),
  head: ({ matches }) => pageHead(matches, "motivation"),
  component: Motivation,
});

function Motivation() {
  const { text } = useSite();
  const { data: motivation } = useSuspenseQuery(entriesQuery);
  return (
    <PageShell
      eyebrow="Mindset"
      title="Music motivation"
      intro={text("motivation_intro")}
    >
      <ul className="mx-auto grid max-w-6xl px-6 pb-24 md:grid-cols-2 md:px-12">
        {motivation.map((m) => (
          <li key={m.id} className="border-t border-border py-10 md:odd:pr-10 md:even:pl-10">
            <p className="font-display text-4xl leading-none md:text-5xl">{m.title}</p>
            <p className="mt-4 text-muted-foreground">{m.body}</p>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
