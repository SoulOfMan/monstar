import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteBrand, SiteFooter, SiteNav } from "@/components/site/site-nav";
import { credits as artists, testimonials } from "@/lib/site-content";
import { useEffect, useRef, useState } from "react";
import heroVideo from "@/assets/monstar_hero_v2.mp4.asset.json";
import monstarLogo from "@/assets/monstar-logo.png.asset.json";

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

const services = [
  { n: "01", t: "Production", d: "Full records from first chord to final bounce — drums, synths, arrangement." },
  { n: "02", t: "Songwriting", d: "Toplines, hooks and lyrics written to fit your voice and your story." },
  { n: "03", t: "Mix & Polish", d: "Wide, punchy, loud where it counts. Ready for streaming and radio." },
];

function ScrollHero() {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [p, setP] = useState(0);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reveal = () => setVideoReady(true);
    // Cached media can be ready before hydration attaches the event handlers.
    if (v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA || v.error) reveal();
    v.addEventListener("loadeddata", reveal);
    v.addEventListener("error", reveal);
    // Never trap visitors behind a loading screen on a stalled connection.
    const fallback = window.setTimeout(reveal, 12000);
    return () => {
      window.clearTimeout(fallback);
      v.removeEventListener("loadeddata", reveal);
      v.removeEventListener("error", reveal);
    };
  }, []);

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
        <header className="absolute inset-x-0 top-0 z-10 flex flex-col gap-3 px-6 py-6 md:flex-row md:items-center md:justify-between md:px-12">
          <SiteBrand />
          <SiteNav />
        </header>
        <div
          className="pointer-events-none absolute bottom-[24%] right-0 flex justify-center md:bottom-auto md:right-[8%] md:top-[12%]"
          style={{ opacity: 1 - titleOut, transform: `translateY(${-titleOut * 100}px) rotate(${-titleOut * 12}deg) scale(${1 - titleOut * 0.15})` }}
        >
          <img
            src={monstarLogo.url}
            alt=""
            aria-hidden="true"
            width={500}
            height={500}
            fetchPriority="high"
            className="hero-logo h-auto max-h-[46svh] w-[160px] object-contain md:w-[440px]"
          />
        </div>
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
        <div
          role="status"
          aria-label="Loading MonStar video"
          aria-hidden={videoReady}
          className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-background ${videoReady ? "hero-preloader-ready pointer-events-none" : "visible opacity-100"}`}
        >
          <img
            src={monstarLogo.url}
            alt=""
            width={500}
            height={500}
            fetchPriority="high"
            className="hero-preloader-logo h-56 w-56 object-contain md:h-72 md:w-72"
          />
          <div className="mt-8 h-px w-24 overflow-hidden bg-border" aria-hidden="true">
            <div className="hero-preloader-line h-full w-1/2 bg-primary" />
          </div>
        </div>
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

      <section id="explore" className="mx-auto max-w-6xl px-6 pb-32 md:px-12">
        <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">For artists, producers & fans</p>
        <h2 className="font-display mb-12 text-6xl md:text-7xl">Explore</h2>
        <ul className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {explore.map((e, i) => (
            <li key={e.t} className="bg-background">
              <Link
                to={e.to}
                {...(e.hash ? { hash: e.hash } : {})}
                className="group block h-full p-8 transition-colors hover:bg-card"
              >
                <span className="text-sm tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display mt-4 text-3xl transition-colors group-hover:text-primary">{e.t}</h3>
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
        <p className="mb-12 max-w-xl text-muted-foreground">
          Production and recording credits include:
        </p>
        <ul className="grid md:grid-cols-2">
          {artists.map((a, i) => (
            <li
              key={a}
              className="group flex items-baseline gap-5 border-t border-border py-6 md:odd:border-r md:odd:pr-8 md:even:border-l md:even:pl-8"
            >
              <span className="text-sm tabular-nums text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display truncate text-4xl transition-colors group-hover:text-primary md:text-5xl">
                {a}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="testimonials" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-32 md:px-12">
          <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">Word from the studio</p>
          <h2 className="font-display mb-12 text-6xl md:text-7xl">Testimonials</h2>
          <ul className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <li key={t.name}>
                <figure className="flex h-full flex-col rounded-lg border border-border bg-card p-8">
                  <span className="font-display text-6xl leading-none text-primary" aria-hidden="true">“</span>
                  <blockquote className="mt-2 flex-1 text-lg leading-relaxed text-foreground">{t.quote}</blockquote>
                  <figcaption className="mt-8 border-t border-border pt-5">
                    <span className="font-display block text-2xl">{t.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{t.role}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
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

      <SiteFooter />
    </main>
  );
}
