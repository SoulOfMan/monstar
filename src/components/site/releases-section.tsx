import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { useSite } from "@/lib/site-query";
import { FallbackImage } from "./fallback-image";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Release covers from Spotify; each one opens the release there. Hidden until the first release is added. */
export function ReleasesSection() {
  const root = useRef<HTMLElement>(null);
  const { text, releases } = useSite();

  // Scroll position drives --h (heading) and --t (each cover); CSS defaults both to 1.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const head = el.querySelector<HTMLElement>(".releases-head");
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".release-card"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const width = el.clientWidth || 1;
      if (head) head.style.setProperty("--h", String(clamp01((vh * 0.92 - head.getBoundingClientRect().top) / (vh * 0.4))));
      for (const card of cards) {
        const parent = card.offsetParent instanceof HTMLElement ? card.offsetParent.getBoundingClientRect().top : 0;
        // Covers further right start later, so each row sweeps in left to right.
        const delay = (card.offsetLeft / width) * vh * 0.18;
        card.style.setProperty("--t", String(clamp01((vh * 0.97 - (parent + card.offsetTop) - delay) / (vh * 0.3))));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [releases.length]);

  if (releases.length === 0) return null;
  return (
    <section ref={root} id="releases" className="mx-auto max-w-6xl overflow-hidden px-6 pt-32 md:px-12">
      <div className="releases-head mb-12">
        <p className="releases-head-eyebrow mb-4 text-sm uppercase tracking-[0.35em] text-primary">{text("releases_eyebrow")}</p>
        <h2 className="releases-head-title font-display text-6xl md:text-7xl">{text("releases_heading")}</h2>
      </div>
      <ul className="relative grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
        {releases.map((release) => {
          const initial = <span aria-hidden="true" className="font-display text-7xl text-muted-foreground">{release.title.charAt(0)}</span>;
          return (
          <li key={release.id} className="release-card min-w-0">
            <a href={release.link ?? undefined} target="_blank" rel="noopener" className="release-card-link" aria-label={`${release.title} on Spotify`}>
              <span className="release-card-cover">
                {release.image
                  ? <FallbackImage src={release.image} alt="" width={300} height={300} fallback={initial} />
                  : initial}
                <ArrowUpRight className="release-card-arrow" aria-hidden="true" />
              </span>
              <span className="release-card-title font-display mt-4 block text-2xl leading-tight md:text-3xl">{release.title}</span>
              {release.label && <span className="mt-1 block text-sm text-muted-foreground">{release.label}</span>}
            </a>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
