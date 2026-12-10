import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useSite } from "@/lib/site-query";

// A visitor who silenced the music stays in silence on later visits.
const CHOICE_KEY = "monstar-music";
// Browsers hold back sound until the visitor first touches the page, so each of these retries the start.
const wakeEvents = ["pointerdown", "keydown", "touchend", "wheel", "scroll"] as const;

/** The home page's background track with its floating mute button. Renders nothing until a track is uploaded and switched on. */
export function HeroMusic() {
  const { heroMusicUrl, text } = useSite();
  const audio = useRef<HTMLAudioElement>(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.volume = 0.6;
    try { wanted.current = window.localStorage.getItem(CHOICE_KEY) !== "off"; } catch { wanted.current = true; }
    let trying = false;
    const start = () => {
      if (!wanted.current || !el.paused || trying || document.hidden) return;
      trying = true;
      void el.play().catch(() => undefined).finally(() => { trying = false; });
    };
    const onPlaying = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onVisibility = () => { if (document.hidden) el.pause(); else start(); };
    el.addEventListener("playing", onPlaying);
    el.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);
    for (const name of wakeEvents) window.addEventListener(name, start, { passive: true });
    start();
    return () => {
      el.pause();
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const name of wakeEvents) window.removeEventListener(name, start);
    };
  }, [heroMusicUrl]);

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
      <audio ref={audio} src={heroMusicUrl} loop preload="none" />
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        aria-pressed={playing}
        data-testid="hero-music-toggle"
        data-playing={playing}
        className="music-toggle fixed bottom-3 left-5 z-40 grid size-11 md:bottom-5 md:size-12 place-items-center rounded-full border border-border bg-card/85 text-foreground shadow-lg backdrop-blur-sm hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:left-10"
      >
        {playing ? <Volume2 className="size-5 text-primary" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
      </button>
    </>
  );
}
