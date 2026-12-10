import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import monstarLogo from "@/assets/monstar-logo.png.asset.json";
import { HeroMusic } from "@/components/site/hero-music";
import { SocialLinks } from "@/components/site/social-links";
import { Button } from "@/components/ui/button";
import { countdownParts } from "@/lib/launch";
import { pageHead } from "@/lib/seo";
import { launchQuery, useLocked, useSite } from "@/lib/site-query";

export const Route = createFileRoute("/coming-soon")({
  head: ({ matches }) => ({ meta: [...pageHead(matches, "launch").meta, { name: "robots", content: "noindex" }] }),
  component: ComingSoon,
});

function Countdown({ date }: { date: string }) {
  const { text } = useSite();
  const router = useRouter();
  const queryClient = useQueryClient();
  const target = Date.parse(date);
  // The visitor's clock is only known in the browser, so the numbers appear once the page is running.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const parts = now === null ? null : countdownParts(target, now);
  const done = parts?.done ?? false;

  // At zero, ask the server whether the site is open; it decides with its own clock, so keep asking until it agrees.
  useEffect(() => {
    if (!done) return;
    const check = () => void queryClient.invalidateQueries({ queryKey: launchQuery.queryKey }).then(() => router.invalidate());
    check();
    const timer = setInterval(check, 15_000);
    return () => clearInterval(timer);
  }, [done, queryClient, router]);

  const units = [
    { label: text("launch_days"), value: parts?.days },
    { label: text("launch_hours"), value: parts?.hours },
    { label: text("launch_minutes"), value: parts?.minutes },
    { label: text("launch_seconds"), value: parts?.seconds },
  ];
  return (
    <div role="timer" data-testid="countdown" className="mt-10 grid w-full max-w-xl grid-cols-4 gap-2 sm:gap-4">
      {units.map((unit, index) => (
        <div key={index} className="rounded-lg border border-border bg-card px-1 py-4 sm:py-6">
          <p className="font-display text-4xl tabular-nums leading-none text-foreground sm:text-6xl">
            {unit.value === undefined ? "--" : String(unit.value).padStart(2, "0")}
          </p>
          <p className="mt-2 truncate text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-xs">{unit.label}</p>
        </div>
      ))}
    </div>
  );
}

function ComingSoon() {
  const { text, launch } = useSite();
  const locked = useLocked();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-5 py-12 text-center text-foreground">
      <img src={monstarLogo.url} alt="MonStar" width={500} height={500} fetchPriority="high" className="hero-preloader-logo h-40 w-40 object-contain sm:h-56 sm:w-56" />
      {text("launch_eyebrow") && <p className="mt-6 text-sm uppercase tracking-[0.35em] text-primary">{text("launch_eyebrow")}</p>}
      <h1 className="font-display mt-4 max-w-3xl break-words text-5xl leading-[0.95] sm:text-7xl">{text("launch_heading")}</h1>
      {text("launch_message") && <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">{text("launch_message")}</p>}
      {launch.date && <Countdown date={launch.date} />}
      {launch.joinOpen && text("launch_join_button") && (
        <Button asChild size="lg" className="mt-10 rounded-full px-8">
          <Link to="/join">{text("launch_join_button")}</Link>
        </Button>
      )}
      <SocialLinks className="mt-10 justify-center" />
      {/* Only the signed-in owner sees this way in. */}
      {launch.locked && !locked && (
        <Link to="/" className="mt-8 text-sm text-muted-foreground underline hover:text-primary">You are signed in: view the full site</Link>
      )}
      <HeroMusic />
    </main>
  );
}
