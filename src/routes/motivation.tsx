import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { motivation } from "@/lib/site-content";

export const Route = createFileRoute("/motivation")({
  head: () => ({
    meta: [
      { title: "Music Motivation for Artists & Producers | MonStar" },
      { name: "description", content: "Short reminders to keep artists and producers creating, finishing and releasing music." },
      { property: "og:title", content: "Music Motivation for Artists & Producers | MonStar" },
      { property: "og:description", content: "Short reminders to keep artists and producers creating, finishing and releasing music." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Motivation,
});

function Motivation() {
  return (
    <PageShell
      eyebrow="Mindset"
      title="Music motivation"
      intro="For the days the session will not open and the idea will not come."
    >
      <ul className="mx-auto grid max-w-6xl px-6 pb-24 md:grid-cols-2 md:px-12">
        {motivation.map((m) => (
          <li key={m.t} className="border-t border-border py-10 md:odd:pr-10 md:even:pl-10">
            <p className="font-display text-4xl leading-none md:text-5xl">{m.t}</p>
            <p className="mt-4 text-muted-foreground">{m.d}</p>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
