import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Version = "before" | "after";
type Props = { title: string; detail: string; beforeUrl: string; afterUrl: string; beforeLabel: string; afterLabel: string };

// Only one track plays at a time across the page.
let stopCurrent: (() => void) | null = null;

const clock = (seconds: number) => {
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
  const audio = (which: Version) => (which === "before" ? before.current : after.current);

  const pause = () => { before.current?.pause(); after.current?.pause(); setPlaying(false); };
  useEffect(() => () => { if (stopCurrent === pause) stopCurrent = null; before.current?.pause(); after.current?.pause(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async (which: Version) => {
    const element = audio(which);
    if (!element) return;
    if (stopCurrent && stopCurrent !== pause) stopCurrent();
    stopCurrent = pause;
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
    <article className="mix-card rounded-lg border border-border bg-card p-6 md:p-8" data-version={version}>
      <audio ref={before} src={beforeUrl} preload="metadata" {...handlers("before")} />
      <audio ref={after} src={afterUrl} preload="metadata" {...handlers("after")} />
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
      <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <button type="button" onClick={toggle} aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105">
          {playing ? <Pause className="size-6" /> : <Play className="size-6 translate-x-0.5" />}
        </button>
        <div className="min-w-0">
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
