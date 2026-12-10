import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { creditFocus, creditTrackHeight, clamp01 } from "@/lib/credit-scroll";
import { useSite } from "@/lib/site-query";
import { FallbackImage } from "./fallback-image";

const number = (value: number) => String(value).padStart(2, "0");

/** A pinned strip of artist cards; vertical scroll moves the strip sideways, then releases it. */
export function CreditsScroll() {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const currentNumber = useRef<HTMLSpanElement>(null);
  const { text, credits } = useSite();

  useEffect(() => {
    const section = root.current;
    const view = viewport.current;
    const list = track.current;
    if (!section || !view || !list || credits.length === 0) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cards = Array.from(list.querySelectorAll<HTMLElement>(".credit-flash-card"));
    let target = 0;
    let current = 0;
    let travel = 0;
    let range = 1;
    let raf = 0;
    let active = -1;

    const render = () => {
      raf = 0;
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.0005) current = target;
      list.style.transform = `translate3d(${-current * travel}px, 0, 0)`;
      section.style.setProperty("--credits-progress", String(current));

      cards.forEach((card, index) => {
        const focus = creditFocus(index, current, cards.length);
        card.style.setProperty("--focus", String(focus));
        const link = card.querySelector("a");
        if (link) link.setAttribute("tabindex", focus >= 0.5 ? "0" : "-1");
      });
      const nextActive = Math.round(current * (cards.length - 1));
      if (nextActive !== active) {
        active = nextActive;
        if (currentNumber.current) currentNumber.current.textContent = number(active + 1);
      }
      if (current !== target) raf = requestAnimationFrame(render);
    };

    const onScroll = () => {
      if (motion.matches || travel <= 0) return;
      const rect = section.getBoundingClientRect();
      target = clamp01(-rect.top / (range || 1));
      if (!raf) raf = requestAnimationFrame(render);
    };

    const measure = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (motion.matches) {
        section.dataset["animated"] = "false";
        section.style.removeProperty("height");
        list.style.removeProperty("transform");
        cards.forEach((card) => {
          card.style.setProperty("--focus", "1");
          card.querySelector("a")?.removeAttribute("tabindex");
        });
        return;
      }

      list.style.removeProperty("transform");
      travel = Math.max(0, list.scrollWidth - view.clientWidth);
      const stage = section.querySelector<HTMLElement>(".credits-scroll-stage");
      const stageHeight = stage?.offsetHeight ?? window.innerHeight;
      if (travel < 1) {
        section.dataset["animated"] = "false";
        section.style.removeProperty("height");
        return;
      }
      section.dataset["animated"] = "true";
      section.style.height = `${creditTrackHeight(stageHeight, travel, window.innerHeight)}px`;
      range = section.offsetHeight - stageHeight;
      onScroll();
      // A resize or a fresh load partway down the page should land in the right place immediately.
      current = target;
      render();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(list);
    motion.addEventListener("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    measure();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      motion.removeEventListener("change", measure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [credits.length]);

  if (credits.length === 0) return null;

  return (
    <section ref={root} id="credits" className="credits-scroll" data-animated="false" aria-labelledby="credits-scroll-heading">
      <div className="credits-scroll-stage">
        <div className="credits-scroll-head">
          <p className="mb-3 text-xs uppercase tracking-[0.35em] text-primary md:text-sm">{text("credits_eyebrow")}</p>
          <h2 id="credits-scroll-heading" className="font-display text-5xl leading-none md:text-7xl">{text("credits_heading")}</h2>
        </div>

        <div ref={viewport} className="credits-viewport">
          <ol ref={track} className="credits-track">
            {credits.map((credit, index) => (
              <li key={credit.name} className="credit-flash-card" style={{ "--focus": 1 } as React.CSSProperties}>
                <FallbackImage
                  src={credit.image}
                  alt=""
                  width={640}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="credit-flash-image"
                  fallback={<span className="credit-flash-initial font-display" aria-hidden="true">{credit.name.charAt(0)}</span>}
                />
                <div className="credit-flash-shade" aria-hidden="true" />
                <span className="credit-flash-number text-sm tabular-nums">{number(index + 1)}</span>
                <h3 className="credit-flash-name font-display">{credit.name}</h3>
                {credit.link && (
                  <a href={credit.link} target="_blank" rel="noopener" className="credit-flash-link" aria-label={`${credit.name} on Spotify`}>
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="credits-scroll-meta" aria-hidden="true">
          <span className="text-sm tabular-nums text-muted-foreground"><span ref={currentNumber}>01</span> / {number(credits.length)}</span>
          <div className="credits-scroll-progress"><span /></div>
        </div>
      </div>
    </section>
  );
}
