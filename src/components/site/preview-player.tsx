import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { peakAt } from "@/lib/audio-visuals";
import { clock, leaveTurn, loadPeaks, prepare, takeTurn } from "@/components/site/before-after-player";

/** The preview clip of a download, drawn as a waveform the visitor can play and jump around in. */
export function PreviewPlayer({ url, title }: { url: string; title: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const [peaks, setPeaks] = useState<Float32Array | null>(null);
  const [wanted, setWanted] = useState(false);
  const live = useRef({ playing, peaks, duration, time });
  live.current = { playing, peaks, duration, time };

  const pause = useCallback(() => { audio.current?.pause(); setPlaying(false); }, []);
  useEffect(() => () => { leaveTurn(pause); audio.current?.pause(); }, [pause]); // eslint-disable-line react-hooks/exhaustive-deps

  // The clip is in the page the server sends, so its length can be known before this code is listening.
  useEffect(() => {
    const element = audio.current;
    if (element && element.readyState >= 1 && Number.isFinite(element.duration)) setDuration(element.duration);
  }, []);

  // Work out the waveform once the player is near the screen (or on first play for visitors saving data).
  useEffect(() => {
    const element = box.current;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (!element || saving || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setWanted(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    void loadPeaks(url).then((found) => { if (!stale) setPeaks(found); });
    return () => { stale = true; };
  }, [wanted, url]);

  const draw = () => {
    const styles = box.current ? getComputedStyle(box.current) : null;
    const accent = styles?.getPropertyValue("--primary").trim() || "#fff";
    const quiet = styles?.getPropertyValue("--muted-foreground").trim() || "#888";
    const state = live.current;
    const element = audio.current;
    const position = state.duration ? Math.min(1, (state.playing && element ? element.currentTime : state.time) / state.duration) : 0;
    const wave = prepare(canvas.current);
    if (!wave) return;
    const { context, width, height } = wave;
    const middle = height / 2;
    if (!state.peaks) {
      context.fillStyle = quiet;
      context.globalAlpha = 0.4;
      context.fillRect(0, middle - 0.5, width, 1);
      context.globalAlpha = 1;
      context.fillStyle = accent;
      context.fillRect(0, middle - 0.5, width * position, 1);
      return;
    }
    const columns = Math.max(1, Math.floor(width / 3));
    let top = 0.05;
    for (const value of state.peaks) if (value > top) top = value;
    for (let i = 0; i < columns; i += 1) {
      const tall = Math.max(1, (peakAt(state.peaks, i, columns) / top) * (height - 2));
      const played = (i + 0.5) / columns <= position;
      context.globalAlpha = played ? 1 : 0.55;
      context.fillStyle = played ? accent : quiet;
      context.fillRect(i * 3, middle - tall / 2, 2, tall);
    }
    context.globalAlpha = 1;
  };
  useEffect(() => {
    draw();
    if (!playing) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (!calm || now - last > 250) { last = now; draw(); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, peaks, duration, time]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(element);
    return () => observer.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async () => {
    const element = audio.current;
    if (!element) return;
    if (playing) { pause(); return; }
    takeTurn(pause);
    setWanted(true);
    try { await element.play(); setPlaying(true); setFailed(false); }
    catch { setPlaying(false); setFailed(true); }
  };
  const seek = (value: number) => {
    if (audio.current) audio.current.currentTime = value;
    setTime(value);
  };

  return (
    <div ref={box} data-wave={peaks ? "ready" : "pending"} className="mt-4 rounded-lg border border-border bg-card p-4 md:p-5">
      <audio ref={audio} src={url} preload="metadata"
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => { if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration); }}
        onEnded={() => { setPlaying(false); setTime(0); }}
        onError={() => { setPlaying(false); setFailed(true); }} />
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <button type="button" onClick={() => void toggle()} aria-label={playing ? `Pause preview of ${title}` : `Play preview of ${title}`}
          className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105">
          {playing ? <Pause className="size-6" /> : <Play className="size-6 translate-x-0.5" />}
        </button>
        <div className="min-w-0">
          <canvas ref={canvas} aria-hidden="true" data-visual="wave" className="mb-2 block h-16 w-full cursor-pointer"
            onClick={(event) => {
              const area = event.currentTarget.getBoundingClientRect();
              if (duration && area.width) seek(Math.min(duration, Math.max(0, ((event.clientX - area.left) / area.width) * duration)));
            }} />
          <input type="range" min={0} max={duration || 0} step={0.1} value={Math.min(time, duration || 0)} disabled={!duration}
            onChange={(event) => seek(Number(event.currentTarget.value))} aria-label={`Position in preview of ${title}`}
            aria-valuetext={`${clock(time)} of ${clock(duration)}`} className="mix-range w-full"
            style={{ "--played": duration ? `${(time / duration) * 100}%` : "0%" } as React.CSSProperties} />
          <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>
        </div>
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-destructive">This preview could not be played. Please try again.</p>}
    </div>
  );
}
