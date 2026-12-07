import { createFileRoute, ClientOnly, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { PageShell } from "@/components/site/page-shell";
import { listFanPins } from "@/lib/content.functions";
import { placeName } from "@/lib/fan-location";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";

const pinsQuery = queryOptions({ queryKey: ["fan-pins"], queryFn: () => listFanPins() });
// The map library needs a browser, so it loads only there.
const FanMapCanvas = lazy(() => import("@/components/site/fan-map-canvas"));

export const Route = createFileRoute("/fan-map")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pinsQuery),
  head: ({ matches }) => pageHead(matches, "fanmap"),
  component: FanMap,
});

function MapPlaceholder() {
  return <div className="grid h-full place-items-center text-sm text-muted-foreground">Loading the map…</div>;
}

function FanMap() {
  const { text } = useSite();
  const { data } = useSuspenseQuery(pinsQuery);
  const byCountry = new Map<string, number>();
  for (const group of data.groups) byCountry.set(group.country, (byCountry.get(group.country) ?? 0) + group.count);
  const countries = [...byCountry.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <PageShell
      eyebrow="Community"
      title="Fan map"
      intro={text("fanmap_intro")}
      lead={
        <p className="mt-4 font-display text-2xl md:text-3xl" data-testid="fan-count">
          {data.fans === 0
            ? "Be the first pin on the map."
            : `${data.fans} ${data.fans === 1 ? "fan" : "fans"} in ${data.countries} ${data.countries === 1 ? "country" : "countries"}`}
        </p>
      }
      stage={
        <div className="fan-map h-full w-full bg-card">
          <ClientOnly fallback={<MapPlaceholder />}>
            <Suspense fallback={<MapPlaceholder />}>
              <FanMapCanvas groups={data.groups} />
            </Suspense>
          </ClientOnly>
        </div>
      }
    >
      <div className="mx-auto max-w-6xl px-6 pb-24 pt-4 md:px-12">
        {countries.length > 0 && (
          <ul aria-label="Fans by country" className="grid border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {countries.map(([country, count]) => (
              <li key={country} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-border py-4 sm:pr-8">
                <span className="truncate text-foreground">{country}</span>
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        )}
        {data.groups.some((group) => group.city) && (
          <p className="mt-6 text-sm text-muted-foreground">
            Top cities: {data.groups.filter((group) => group.city).slice(0, 5).map((group) => placeName(group)).join(" · ")}
          </p>
        )}
        <Link to="/join" className="mt-10 inline-block rounded-full border border-primary px-8 py-3 text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
          {text("fanmap_button")}
        </Link>
      </div>
    </PageShell>
  );
}
