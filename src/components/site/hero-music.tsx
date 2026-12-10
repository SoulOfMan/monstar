import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useSite } from "@/lib/site-query";

// A visitor who silenced the music stays in silence on later visits.
const CHOICE_KEY = "monstar-music";
export const HOME_MUSIC_CONTROL_DELAY_MS = 8000;
// A wheel or touch scroll is a visitor gesture, so the track can start without a separate click.
const wakeEvents = ["wheel", "scroll", "touchstart", "pointerdown", "keydown", "touchend"] as const;

/** Background music with its floating sound button. The home page delays that button until playback has begun. */
export function HeroMusic({ delayControl = false }: { delayControl?: boolean }) {
  const { heroMusicUrl, text } = useSite();
  const audio = useRef<HTMLAudioElement>(null);
  const wanted = useRef(true);
  const controlDelay = delayControl ? HOME_MUSIC_CONTROL_DELAY_MS : 0;
  const [playing, setPlaying] = useState(false);
  const [controlVisible, setControlVisible] = useState(controlDelay === 0);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.volume = 0.6;
    try { wanted.current = window.localStorage.getItem(CHOICE_KEY) !== "off"; } catch { wanted.current = true; }
    let trying = false;
    let revealed = controlDelay === 0;
    let playedMs = 0;
    let playingSince: number | null = null;
    let revealTimer: number | undefined;
    setPlaying(false);
    setControlVisible(revealed);

    const start = () => {
      if (!wanted.current || !el.paused || trying || document.hidden) return;
      trying = true;
      void el.play().catch(() => undefined).finally(() => { trying = false; });
    };
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setControlVisible(true);
    };
    const stopControlClock = () => {
      if (playingSince !== null) {
        playedMs += performance.now() - playingSince;
        playingSince = null;
      }
      if (revealTimer !== undefined) window.clearTimeout(revealTimer);
      revealTimer = undefined;
    };
    const watchControl = () => {
      if (revealed || playingSince !== null) return;
      const remaining = Math.max(0, controlDelay - playedMs);
      if (remaining === 0) { reveal(); return; }
      playingSince = performance.now();
      revealTimer = window.setTimeout(() => {
        playedMs = controlDelay;
        playingSince = null;
        revealTimer = undefined;
        reveal();
      }, remaining);
    };
    const onPlaying = () => { setPlaying(true); watchControl(); };
    const onPause = () => { setPlaying(false); stopControlClock(); };
    const onVisibility = () => { if (document.hidden) el.pause(); else start(); };
    el.addEventListener("playing", onPlaying);
    el.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);
    for (const name of wakeEvents) window.addEventListener(name, start, { passive: true });
    start();
    return () => {
      el.pause();
      stopControlClock();
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const name of wakeEvents) window.removeEventListener(name, start);
    };
  }, [heroMusicUrl, controlDelay]);

  if (!heroMusicUrl) return null;

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    wanted.current = !playing;
    try {
      if (wanted.current) window.localStorage.removeItem(CHOICE_KEY);
      else window.localStorage.setItem(CHOICE_KEY, "off");
    } catch { /* Private browsing: the choice lasts for this visit only. */ }
    if (wanted.current) void el.play().catch(() => undefined);
    else el.pause();
  };
  const label = playing ? text("hero_music_mute") : text("hero_music_unmute");

  return (
    <>
      <audio ref={audio} src={heroMusicUrl} loop preload="auto" data-testid="hero-music-audio" />
      {controlVisible && (
        <button
          type="button"
          onClick={toggle}
          aria-label={label}
          title={label}
          aria-pressed={playing}
          data-testid="hero-music-toggle"
          data-playing={playing}
          className="music-toggle animate-in fade-in zoom-in-90 slide-in-from-bottom-2 fixed bottom-2 left-5 z-40 grid size-11 place-items-center rounded-full border border-border bg-card/85 text-foreground shadow-lg backdrop-blur-sm duration-300 hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:bottom-5 md:left-10 md:size-12"
        >
          {playing ? <Volume2 className="size-5 text-primary" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
        </button>
      )}
    </>
  );
}
