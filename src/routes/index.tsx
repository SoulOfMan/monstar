import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter } from "@/components/site/site-nav";
import { HeroNav } from "@/components/site/hero-nav";
import { Button } from "@/components/ui/button";
import { ArrowDown, Play } from "lucide-react";
import { credits as artists, testimonials } from "@/lib/site-content";
import { useEffect, useRef, useState } from "react";
import heroVideo from "@/assets/monstar_hero_v2.mp4.asset.json";
import aboutClip from "@/assets/monstar_about.mp4.asset.json";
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

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
// Shares of the scroll track: the hero clip, a crossfade, then the about clip.
const HERO_END = 0.46;
const ABOUT_START = 0.54;
const TRACK_VH = 800;

function scrub(v: HTMLVideoElement | null, q: number) {
  if (!v || !v.duration || Number.isNaN(v.duration)) return;
  const t = q * (v.duration - 0.05);
  if (Math.abs(v.currentTime - t) > 0.01) v.currentTime = t;
}

function ScrollHero() {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const aboutVideo = useRef<HTMLVideoElement>(null);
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
      const stage = w.querySelector<HTMLElement>(".hero-stage");
      const total = r.height - (stage?.clientHeight ?? window.innerHeight);
      target = clamp01(-r.top / (total || 1));
    };
    const tick = () => {
      current += (target - current) * (reduce ? 1 : 0.12);
      setP(current);
      if (current < ABOUT_START + 0.02) scrub(v, clamp01(current / HERO_END));
      if (current > HERO_END - 0.02) scrub(aboutVideo.current, clamp01((current - ABOUT_START) / (1 - ABOUT_START)));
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

  const heroP = clamp01(p / HERO_END);
  const cross = clamp01((p - HERO_END) / (ABOUT_START - HERO_END));
  const aboutP = clamp01((p - ABOUT_START) / (1 - ABOUT_START));
  const titleOut = Math.min(1, heroP / 0.35);
  const tagIn = clamp01((heroP - 0.55) / 0.3) * (1 - cross);
  const headIn = clamp01(aboutP / 0.1);
  const leadIn = clamp01((aboutP - 0.16) / 0.16);
  const creditsIn = clamp01((aboutP - 0.44) / 0.16);
  const rise = (n: number) => ({ opacity: n, transform: `translateY(${(1 - n) * 28}px)` });
  const nextTarget = p > 0.82 ? "explore" : "about";

  return (
    <section ref={wrap} className="relative" style={{ height: `${TRACK_VH}vh` }} aria-label="Intro and about">
      {/* Lands where the about text is fully on screen. */}
      <span id="about" aria-hidden="true" className="absolute left-0" style={{ top: `calc((${TRACK_VH}vh - 97svh) * 0.86)` }} />
      <div className="hero-stage sticky top-0 w-full overflow-hidden">
        <video
          ref={video}
          src={heroVideo.url}
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ transform: `scale(${1 + heroP * 0.15 + cross * 0.5})` }}
        />
        <div className="absolute inset-0 hero-reference-shade" style={{ opacity: 1 - cross }} />
        {/* The about clip fades up through the end of the hero clip, so the two read as one shot. */}
        <video
          ref={aboutVideo}
          src={aboutClip.url}
          muted
          playsInline
          preload={videoReady ? "auto" : "none"}
          aria-hidden="true"
          className="about-video absolute inset-0 h-full w-full object-cover"
          style={{ opacity: cross, visibility: cross > 0 ? "visible" : "hidden", transform: `scale(${1.18 - cross * 0.18 + aboutP * 0.06})` }}
        />
        <div className="about-shade absolute inset-0" style={{ opacity: cross }} />
        <header className="hero-header absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3">
          <Link to="/" aria-label="MonStar home" className="hero-brand flex shrink-0 items-center gap-2" style={{ opacity: 1 - titleOut, transform: `translateY(${-titleOut * 30}px)` }}>
            <img src={monstarLogo.url} alt="" width={500} height={500} fetchPriority="high" className="hero-brand-logo object-contain" />
            <span className="font-display">MON★STAR</span>
          </Link>
          <HeroNav />
        </header>
        <div
          className="hero-opening absolute inset-x-0 bottom-0"
          style={{ opacity: 1 - titleOut, visibility: titleOut > 0.99 ? "hidden" : "visible", transform: `translateY(${-titleOut * 80}px)` }}
        >
          <p className="hero-role text-xs uppercase text-foreground md:text-sm">Producer · Songwriter</p>
          <h1 className="hero-title font-display">MONSTAR</h1>
          <div className="hero-actions flex flex-wrap items-center gap-3">
            <Button asChild className="hero-primary-action">
              <Link to="/downloads" hash="packs">Explore sound kits</Link>
            </Button>
            <Button variant="outline" disabled className="hero-listen-action" title="Waiting for MonStar’s latest beat">
              <Play className="fill-current" /> Latest beat coming soon
            </Button>
          </div>
        </div>
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center"
          style={{ opacity: tagIn, transform: `translateY(${(1 - tagIn) * 40}px) scale(${1 + cross * 0.3})` }}
        >
          <p className="font-display max-w-4xl text-5xl leading-none md:text-8xl">
            The city is the <span className="text-primary text-glow">instrument.</span>
          </p>
        </div>
        <div className="about-copy pointer-events-none absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <div style={rise(headIn)}>
                <p className="mb-3 text-sm uppercase tracking-[0.35em] text-primary">Music</p>
                <h2 className="font-display text-6xl md:text-8xl">About</h2>
              </div>
              <p className="mt-5 text-xl leading-snug text-foreground md:text-3xl" style={rise(leadIn)}>
                MonStar is an independent Afrobeats artist, producer, and mix and master engineer.
              </p>
              <p className="about-credits mt-4 text-base leading-relaxed md:text-lg" style={rise(creditsIn)}>
                His production and recording credits span well-known Nigerian acts, including{" "}
                <span className="text-foreground">Fireboy DML, Davido, Reminisce, Wande Coal, Peruzzi, 9ice, Terry Apala, Zinoleesky and Portable</span>.
              </p>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Continue down the page" title="Continue down the page" className="hero-scroll absolute bottom-5 right-5 z-10 md:right-10" onClick={() => document.getElementById(nextTarget)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
          <ArrowDown />
        </Button>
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

      <section id="explore" className="mx-auto max-w-6xl px-6 py-32 md:px-12">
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
