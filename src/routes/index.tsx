import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import heroVideo from "@/assets/monstar_hero_v2.mp4.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MonStar — Afrobeats Artist, Producer & Mix/Master Engineer" },
      { name: "description", content: "MonStar is an independent Afrobeats artist, producer and mix and master engineer whose credits span Fireboy DML, Davido, Wande Coal and more." },
      { property: "og:title", content: "MonStar — Afrobeats Artist, Producer & Mix/Master Engineer" },
      { property: "og:description", content: "Independent Afrobeats artist, producer and mix and master engineer. Production and recording credits include Fireboy DML, Davido, Reminisce, Wande Coal, Peruzzi, 9ice, Terry Apala, Zinoleesky and Portable." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const credits = [
  { year: "2026", title: "Neon Skyline", role: "Producer · Writer", artist: "Kaya Rhodes" },
  { year: "2025", title: "After Hours Static", role: "Producer", artist: "JVLN" },
  { year: "2025", title: "Glass City", role: "Songwriter", artist: "Mira Sol" },
  { year: "2024", title: "Reflections", role: "Producer · Mix", artist: "Odell Grey" },
];

const services = [
  { n: "01", t: "Production", d: "Full records from first chord to final bounce — drums, synths, arrangement." },
  { n: "02", t: "Songwriting", d: "Toplines, hooks and lyrics written to fit your voice and your story." },
  { n: "03", t: "Mix & Polish", d: "Wide, punchy, loud where it counts. Ready for streaming and radio." },
];

function ScrollHero() {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const v = video.current;
    const w = wrap.current;
    if (!v || !w) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0;
    let current = 0;
    let raf = 0;
    const onScroll = () => {
      const r = w.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      target = Math.min(1, Math.max(0, -r.top / (total || 1)));
    };
    const tick = () => {
      current += (target - current) * (reduce ? 1 : 0.12);
      setP(current);
      if (v.duration && !Number.isNaN(v.duration)) {
        const t = current * (v.duration - 0.05);
        if (Math.abs(v.currentTime - t) > 0.01) v.currentTime = t;
      }
      raf = requestAnimationFrame(tick);
    };
    v.pause();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const titleOut = Math.min(1, p / 0.35);
  const tagIn = Math.min(1, Math.max(0, (p - 0.55) / 0.3));

  return (
    <section ref={wrap} className="relative h-[400vh]" aria-label="Intro">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <video
          ref={video}
          src={heroVideo.url}
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: `scale(${1 + p * 0.15})` }}
        />
        <div className="absolute inset-0 bg-hero-shade" />
        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-6 md:px-12">
          <span className="font-display text-2xl tracking-wide">MON<span className="text-primary">★</span>STAR</span>
          <nav className="hidden gap-8 text-sm uppercase tracking-[0.2em] text-foreground/80 md:flex">
            <a href="#about" className="hover:text-primary">About</a>
            <a href="#work" className="hover:text-primary">Work</a>
            <a href="#contact" className="hover:text-primary">Contact</a>
          </nav>
        </header>
        <div
          className="absolute inset-x-0 bottom-0 px-6 pb-16 md:px-12"
          style={{ opacity: 1 - titleOut, transform: `translateY(${-titleOut * 80}px)` }}
        >
          <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">Producer · Songwriter</p>
          <h1 className="font-display text-[22vw] leading-[0.8] md:text-[16vw]">MONSTAR</h1>
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center px-6 text-center"
          style={{ opacity: tagIn, transform: `translateY(${(1 - tagIn) * 40}px)` }}
        >
          <p className="font-display max-w-4xl text-5xl leading-none md:text-8xl">
            The city is the <span className="text-primary text-glow">instrument.</span>
          </p>
        </div>
        <div className="absolute bottom-6 right-6 text-xs uppercase tracking-[0.3em] text-foreground/60 md:right-12">
          Scroll {Math.round(p * 100)}%
        </div>
        <div className="absolute bottom-0 left-0 h-0.5 bg-primary" style={{ width: `${p * 100}%` }} />
      </div>
    </section>
  );
}

function Index() {
  return (
    <main className="bg-background text-foreground">
      <ScrollHero />

      <section id="about" className="mx-auto grid max-w-6xl gap-12 px-6 py-32 md:grid-cols-[1fr_1.4fr] md:px-12">
        <div>
          <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">Music</p>
          <h2 className="font-display text-6xl md:text-7xl">About</h2>
        </div>
        <div className="space-y-6 text-lg leading-relaxed text-muted-foreground">
          <p className="text-2xl text-foreground">
            MonStar is an independent Afrobeats artist, producer, and mix and master engineer.
          </p>
          <p>
            His production and recording credits span well-known Nigerian acts, including{" "}
            <span className="text-foreground">Fireboy DML, Davido, Reminisce, Wande Coal, Peruzzi, 9ice, Terry Apala, Zinoleesky and Portable</span>.
          </p>
        </div>
      </section>

      <section className="border-y border-border">
        <div className="mx-auto grid max-w-6xl md:grid-cols-3">
          {services.map((s) => (
            <div key={s.n} className="border-border p-10 md:border-r md:last:border-r-0">
              <span className="text-sm text-primary">{s.n}</span>
              <h3 className="font-display mt-4 text-4xl">{s.t}</h3>
              <p className="mt-4 text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="work" className="mx-auto max-w-6xl px-6 py-32 md:px-12">
        <h2 className="font-display mb-12 text-6xl md:text-7xl">Selected work</h2>
        <ul>
          {credits.map((c) => (
            <li
              key={c.title}
              className="group grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-4 border-t border-border py-8 md:grid-cols-[6rem_minmax(0,1fr)_14rem_12rem]"
            >
              <span className="text-sm text-muted-foreground">{c.year}</span>
              <span className="font-display truncate text-4xl transition-colors group-hover:text-primary md:text-5xl">
                {c.title}
              </span>
              <span className="col-start-2 text-muted-foreground md:col-start-auto">{c.artist}</span>
              <span className="col-start-2 text-sm uppercase tracking-[0.2em] text-primary md:col-start-auto md:text-right">
                {c.role}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="relative overflow-hidden px-6 py-40 text-center md:px-12">
        <div className="absolute inset-0 bg-contact-glow" />
        <div className="relative">
          <p className="text-sm uppercase tracking-[0.35em] text-primary">Bookings & collaborations</p>
          <h2 className="font-display mt-6 text-6xl md:text-9xl">Let's make noise.</h2>
          <a
            href="mailto:hello@monstar.music"
            className="mt-12 inline-block rounded-full bg-primary px-10 py-4 text-lg font-medium text-primary-foreground shadow-glow transition-transform hover:scale-105"
          >
            hello@monstar.music
          </a>
        </div>
      </section>

      <footer className="flex flex-col items-center justify-between gap-4 border-t border-border px-6 py-8 text-sm text-muted-foreground md:flex-row md:px-12">
        <span>© 2026 MonStar</span>
        <div className="flex gap-6">
          <a href="#" className="hover:text-primary">Instagram</a>
          <a href="#" className="hover:text-primary">Spotify</a>
          <a href="#" className="hover:text-primary">YouTube</a>
        </div>
      </footer>
    </main>
  );
}
