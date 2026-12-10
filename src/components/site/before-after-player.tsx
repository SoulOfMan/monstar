import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { frequencyPosition, peakAt, levelsFrom, spectrumBands } from "@/lib/audio-visuals";

type Version = "before" | "after";
type Props = { title: string; detail: string; beforeUrl: string; afterUrl: string; beforeLabel: string; afterLabel: string };

// Only one track plays at a time across the page.
let stopCurrent: (() => void) | null = null;
/** Other players on the page (the download preview) join the same one-at-a-time rule. */
export function takeTurn(pause: () => void) { if (stopCurrent && stopCurrent !== pause) stopCurrent(); stopCurrent = pause; }
export function leaveTurn(pause: () => void) { if (stopCurrent === pause) stopCurrent = null; }

// One audio engine for the page; browsers allow it to start only after a tap, so it is created on first play.
let engine: AudioContext | null = null;
type AudioWindow = { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext; OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };

// Waveforms are worked out one track at a time and remembered, so a long page never decodes several files at once.
const PEAKS = 600;
const waveforms = new Map<string, Promise<Float32Array | null>>();
let decoding: Promise<unknown> = Promise.resolve();
async function decodePeaks(url: string) {
  const view = window as unknown as AudioWindow;
  const Offline = view.OfflineAudioContext ?? view.webkitOfflineAudioContext;
  if (!Offline) return null;
  const response = await fetch(url);
  if (!response.ok) return null;
  const buffer = await new Offline(1, 1, 44100).decodeAudioData(await response.arrayBuffer());
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  return levelsFrom(channels, PEAKS, Math.max(1, Math.floor(buffer.length / PEAKS / 500)));
}
export function loadPeaks(url: string) {
  let pending = waveforms.get(url);
  if (!pending) {
    pending = decoding.then(() => decodePeaks(url)).catch(() => null);
    decoding = pending;
    waveforms.set(url, pending);
  }
  return pending;
}

/** Sizes a canvas for sharp drawing at its on-screen size and clears it. */
export function prepare(canvas: HTMLCanvasElement | null) {
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  return { context, width, height };
}
const spectrumMarks = [[100, "100"], [1000, "1k"], [10000, "10k"]] as const;

export const clock = (seconds: number) => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

/** Plays one of two versions of the same track; switching keeps the place in the song. */
export function BeforeAfterPlayer({ title, detail, beforeUrl, afterUrl, beforeLabel, afterLabel }: Props) {
  const before = useRef<HTMLAudioElement>(null);
  const after = useRef<HTMLAudioElement>(null);
  const [version, setVersion] = useState<Version>("before");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const card = useRef<HTMLElement>(null);
  const waveCanvas = useRef<HTMLCanvasElement>(null);
  const spectrumCanvas = useRef<HTMLCanvasElement>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const [peaks, setPeaks] = useState<{ before: Float32Array | null; after: Float32Array | null } | null>(null);
  const [wanted, setWanted] = useState(false);
  // What the drawing loop needs, readable without restarting the loop on every tick.
  const live = useRef({ version, playing, peaks, duration, time });
  live.current = { version, playing, peaks, duration, time };
  const audio = (which: Version) => (which === "before" ? before.current : after.current);

  const pause = () => { before.current?.pause(); after.current?.pause(); setPlaying(false); };
  useEffect(() => () => { if (stopCurrent === pause) stopCurrent = null; before.current?.pause(); after.current?.pause(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Routes both versions through an analyser for the spectrum. If the browser refuses, the track still plays as normal.
  const listen = () => {
    try {
      const view = window as unknown as AudioWindow;
      const Engine = view.AudioContext ?? view.webkitAudioContext;
      if (!Engine) return;
      const context = (engine ??= new Engine());
      void context.resume();
      if (analyser.current || !before.current || !after.current) return;
      const node = context.createAnalyser();
      node.fftSize = 2048;
      node.smoothingTimeConstant = 0.82;
      context.createMediaElementSource(before.current).connect(node);
      context.createMediaElementSource(after.current).connect(node);
      node.connect(context.destination);
      analyser.current = node;
    } catch { /* keep plain playback */ }
  };

  // Work out the waveform once the card is near the screen (or on first play for visitors saving data).
  useEffect(() => {
    const element = card.current;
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
    void Promise.all([loadPeaks(beforeUrl), loadPeaks(afterUrl)]).then(([first, second]) => { if (!stale) setPeaks({ before: first, after: second }); });
    return () => { stale = true; };
  }, [wanted, beforeUrl, afterUrl]);

  const draw = () => {
    const styles = card.current ? getComputedStyle(card.current) : null;
    const accent = styles?.getPropertyValue("--primary").trim() || "#fff";
    const quiet = styles?.getPropertyValue("--muted-foreground").trim() || "#888";
    const state = live.current;
    const element = audio(state.version);
    const position = state.duration ? Math.min(1, (state.playing && element ? element.currentTime : state.time) / state.duration) : 0;

    const wave = prepare(waveCanvas.current);
    if (wave) {
      const { context, width, height } = wave;
      const mine = state.peaks?.[state.version] ?? null;
      const other = state.peaks?.[state.version === "before" ? "after" : "before"] ?? null;
      const columns = Math.max(1, Math.floor(width / 3));
      const middle = height / 2;
      if (!mine) {
        context.fillStyle = quiet;
        context.globalAlpha = 0.4;
        context.fillRect(0, middle - 0.5, width, 1);
        context.globalAlpha = 1;
        context.fillStyle = accent;
        context.fillRect(0, middle - 0.5, width * position, 1);
      } else {
        // Both versions share one scale, so a louder master looks taller than the mix it came from.
        let top = 0.05;
        for (const list of [mine, other]) if (list) for (const value of list) if (value > top) top = value;
        const bar = (list: Float32Array, index: number) => Math.max(1, (peakAt(list, index, columns) / top) * (height - 2));
        for (let i = 0; i < columns; i += 1) {
          const x = i * 3;
          if (other) {
            const tall = bar(other, i);
            context.globalAlpha = 0.16;
            context.fillStyle = quiet;
            context.fillRect(x, middle - tall / 2, 2, tall);
          }
          const tall = bar(mine, i);
          const played = (i + 0.5) / columns <= position;
          context.globalAlpha = played ? 1 : 0.55;
          context.fillStyle = played ? accent : quiet;
          context.fillRect(x, middle - tall / 2, 2, tall);
        }
        context.globalAlpha = 1;
      }
    }

    const spectrum = prepare(spectrumCanvas.current);
    if (spectrum) {
      const { context, width, height } = spectrum;
      const floor = height - 14;
      const bars = Math.max(12, Math.min(72, Math.floor(width / 9)));
      const step = width / bars;
      const node = analyser.current;
      const bins = node && state.playing ? new Uint8Array(node.frequencyBinCount) : null;
      if (node && bins) node.getByteFrequencyData(bins);
      const bands = node && engine ? spectrumBands(bars, engine.sampleRate, node.frequencyBinCount) : [];
      context.fillStyle = accent;
      for (let i = 0; i < bars; i += 1) {
        let level = 0;
        const band = bands[i];
        if (bins && band) for (let bin = band.from; bin < band.to; bin += 1) level = Math.max(level, bins[bin] ?? 0);
        const tall = Math.max(2, (level / 255) * floor);
        context.globalAlpha = 0.35 + 0.65 * (level / 255);
        context.fillRect(i * step + 1, floor - tall, Math.max(2, step - 3), tall);
      }
      context.globalAlpha = 0.8;
      context.fillStyle = quiet;
      context.font = "10px system-ui, sans-serif";
      context.textAlign = "center";
      for (const [hz, label] of spectrumMarks) context.fillText(`${label} Hz`, frequencyPosition(hz) * width, height - 2);
      context.globalAlpha = 1;
    }
  };
  // Redraw on every frame while playing (slower for visitors who prefer less motion), and once whenever something changes.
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
  }, [playing, version, peaks, duration, time]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const element = card.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(element);
    return () => observer.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async (which: Version) => {
    const element = audio(which);
    if (!element) return;
    if (stopCurrent && stopCurrent !== pause) stopCurrent();
    stopCurrent = pause;
    setWanted(true);
    listen();
    try { await element.play(); setPlaying(true); setFailed(false); }
    catch { setPlaying(false); setFailed(true); }
  };
  // The server sends the page with the audio already in it, so its details can arrive before this code is listening.
  useEffect(() => {
    const element = before.current;
    if (element && element.readyState >= 1 && Number.isFinite(element.duration)) setDuration(element.duration);
  }, []);
  const toggle = () => { if (playing) pause(); else void start(version); };
  const choose = (next: Version) => {
    if (next === version) return;
    const from = audio(version);
    const to = audio(next);
    if (!from || !to) return;
    to.currentTime = from.currentTime;
    from.pause();
    setVersion(next);
    if (Number.isFinite(to.duration)) setDuration(to.duration);
    if (playing) void start(next);
  };
  const seek = (value: number) => {
    const element = audio(version);
    if (element) element.currentTime = value;
    setTime(value);
  };
  const handlers = (which: Version) => ({
    onTimeUpdate: (event: React.SyntheticEvent<HTMLAudioElement>) => { if (which === version) setTime(event.currentTarget.currentTime); },
    onLoadedMetadata: (event: React.SyntheticEvent<HTMLAudioElement>) => { if (which === version && Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration); },
    onEnded: () => { if (which === version) { setPlaying(false); setTime(0); } },
    onError: () => { if (which === version) { setPlaying(false); setFailed(true); } },
  });
  const options: { id: Version; label: string }[] = [{ id: "before", label: beforeLabel || "Before" }, { id: "after", label: afterLabel || "After" }];

  return (
    <article ref={card} className="mix-card rounded-lg border border-border bg-card p-6 md:p-8" data-version={version} data-wave={peaks?.before && peaks.after ? "ready" : "pending"}>
      {/* crossOrigin lets the analyser read the audio; the storage bucket allows it. */}
      <audio ref={before} src={beforeUrl} crossOrigin="anonymous" preload="metadata" {...handlers("before")} />
      <audio ref={after} src={afterUrl} crossOrigin="anonymous" preload="metadata" {...handlers("after")} />
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <h3 className="font-display text-3xl md:text-4xl">{title}</h3>
          {detail && <p className="mt-2 text-muted-foreground">{detail}</p>}
        </div>
        <div role="group" aria-label={`Version of ${title}`} className="mix-switch grid w-full grid-cols-2 rounded-full border border-border p-1 md:w-64">
          {options.map((option) => (
            <button key={option.id} type="button" aria-pressed={version === option.id} onClick={() => choose(option.id)}
              className="mix-switch-option min-h-11 rounded-full px-4 text-sm uppercase tracking-[0.2em]">
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <canvas ref={spectrumCanvas} aria-hidden="true" data-visual="spectrum" className="mt-6 block h-24 w-full md:h-28" />
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <button type="button" onClick={toggle} aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105">
          {playing ? <Pause className="size-6" /> : <Play className="size-6 translate-x-0.5" />}
        </button>
        <div className="min-w-0">
          <canvas ref={waveCanvas} aria-hidden="true" data-visual="wave" className="mb-2 block h-16 w-full cursor-pointer"
            onClick={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              if (duration && box.width) seek(Math.min(duration, Math.max(0, ((event.clientX - box.left) / box.width) * duration)));
            }} />
          <input type="range" min={0} max={duration || 0} step={0.1} value={Math.min(time, duration || 0)} disabled={!duration}
            onChange={(event) => seek(Number(event.currentTarget.value))} aria-label={`Position in ${title}`}
            aria-valuetext={`${clock(time)} of ${clock(duration)}`} className="mix-range w-full"
            style={{ "--played": duration ? `${(time / duration) * 100}%` : "0%" } as React.CSSProperties} />
          <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>
        </div>
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-destructive">This track could not be played. Please try again.</p>}
    </article>
  );
}
