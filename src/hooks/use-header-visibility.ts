import { useCallback, useEffect, useState } from "react";

/**
 * Hides a sticky header while the visitor scrolls down and brings it back as soon as they scroll up,
 * so it never covers content they are reading but is one flick away. It stays put near the top of the
 * page and for visitors who prefer reduced motion. `reveal` shows it again (for focus or hover).
 */
export function useHeaderVisibility(enabled = true) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) { setHidden(false); return; }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const delta = y - last;
      if (motion.matches || y < 80) { setHidden(false); last = y; return; }
      if (Math.abs(delta) < 6) return;
      setHidden(delta > 0);
      last = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, [enabled]);
  const reveal = useCallback(() => setHidden(false), []);
  return { hidden, reveal };
}
