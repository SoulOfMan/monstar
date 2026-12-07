import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, type PointerEvent } from "react";

const explore = [
  { to: "/downloads", hash: "beats", t: "Beats", d: "For artists — ready to write to." },
  { to: "/downloads", hash: "instrumentals", t: "Instrumentals", d: "Perform, freestyle or listen." },
  { to: "/downloads", hash: "packs", t: "Producer packs", d: "Drum kits and loop packs." },
  { to: "/downloads", hash: "samples", t: "Samples", d: "One-shots, melodies and textures." },
  { to: "/downloads", hash: "presets", t: "Presets", d: "Synth and vocal-chain sounds." },
  { to: "/tutorials", hash: "", t: "Tutorials", d: "Step-by-step walkthroughs." },
  { to: "/tips", hash: "music", t: "Music tips", d: "Habits that lift every record." },
  { to: "/tips", hash: "recording", t: "Recording tips", d: "Get it right at the mic." },
  { to: "/tips", hash: "creating", t: "Creating tips", d: "Start ideas and finish them." },
  { to: "/tips", hash: "networking", t: "Networking", d: "Music moves through people." },
  { to: "/motivation", hash: "", t: "Music motivation", d: "For the hard studio days." },
  { to: "/bio", hash: "", t: "Bio", d: "Who MonStar is and his credits." },
] as const;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// Lets the highlight sit under the pointer.
function trackPointer(e: PointerEvent<HTMLLIElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function ExploreSection() {
  const root = useRef<HTMLElement>(null);

  // Scroll position drives --h (heading) and --t (each tile); CSS defaults both to 1, so
  // everything is visible without scripts and for visitors who prefer reduced motion.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const head = el.querySelector<HTMLElement>(".explore-head");
    const list = el.querySelector<HTMLElement>("ul");
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".explore-card"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      if (head) {
        const r = head.getBoundingClientRect();
        head.style.setProperty("--h", String(clamp01((vh * 0.92 - r.top) / (vh * 0.4))));
      }
      if (!list) return;
      const lr = list.getBoundingClientRect();
      for (const c of cards) {
        // Tiles further right start later, so each row sweeps in left to right.
        const delay = (c.offsetLeft / (lr.width || 1)) * vh * 0.18;
        const top = lr.top + c.offsetTop;
        c.style.setProperty("--t", String(clamp01((vh * 0.95 - top - delay) / (vh * 0.3))));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={root} id="explore" className="mx-auto max-w-6xl overflow-hidden px-6 py-32 md:px-12">
      <div className="explore-head mb-12">
        <p className="explore-head-eyebrow mb-4 text-sm uppercase tracking-[0.35em] text-primary">For artists, producers & fans</p>
        <h2 className="explore-head-title font-display text-6xl md:text-7xl">Explore</h2>
        <div className="explore-head-rule mt-8 h-px bg-primary" aria-hidden="true" />
      </div>
      <ul className="relative grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {explore.map((e, i) => (
          <li key={e.t} className="explore-card bg-background" onPointerMove={trackPointer}>
            <Link to={e.to} {...(e.hash ? { hash: e.hash } : {})} className="explore-card-link">
              <span className="explore-card-num text-sm tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <ArrowUpRight className="explore-card-arrow" aria-hidden="true" />
              <h3 className="explore-card-title font-display mt-4 text-3xl">{e.t}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{e.d}</p>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/join"
        className="mt-10 inline-block rounded-full border border-primary px-8 py-3 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        Join the community
      </Link>
    </section>
  );
}
