import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SNIPPET_SECONDS, snippetRange } from "@/lib/preview-snippet";
import { fieldClass } from "./shared";

export type SnippetChoice = { file: File; start: number };

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

/** Picks the preview track and which 40 seconds of it visitors hear; the admin can listen to the choice before saving. */
export function PreviewSnippetField({ label, hint, onChange }: { label: string; hint: string; onChange: (choice: SnippetChoice | null) => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState("");
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [playing, setPlaying] = useState(false);
  const report = useRef(onChange);
  report.current = onChange;
  const range = snippetRange(duration, start);

  useEffect(() => {
    if (!file) { setSource(""); return; }
    const link = URL.createObjectURL(file);
    setSource(link);
    return () => URL.revokeObjectURL(link);
  }, [file]);
  useEffect(() => { report.current(file ? { file, start: range.start } : null); }, [file, range.start]);
  useEffect(() => () => report.current(null), []);

  const stop = () => { audio.current?.pause(); setPlaying(false); };
  const listen = async () => {
    const element = audio.current;
    if (!element) return;
    if (playing) { stop(); return; }
    element.currentTime = range.start;
    try { await element.play(); setPlaying(true); } catch { setPlaying(false); }
  };

  return (
    <div className="grid gap-3">
      <label className="block text-sm font-medium text-foreground">
        {label}
        <input name="preview" type="file" accept="audio/*" className={fieldClass}
          onChange={(event) => { stop(); setDuration(0); setStart(0); setFile(event.currentTarget.files?.[0] ?? null); }} />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span>
      </label>
      {source && (
        <audio ref={audio} src={source} preload="metadata" className="hidden"
          onLoadedMetadata={(event) => { if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration); }}
          onTimeUpdate={(event) => { if (event.currentTarget.currentTime >= range.end) stop(); }}
          onEnded={() => setPlaying(false)} />
      )}
      {file && duration > 0 && (
        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground" data-snippet={range.whole ? "whole" : "cut"}>
          {range.whole ? (
            <p>This clip is {clock(duration)} long, so visitors hear all of it.</p>
          ) : (
            <label className="block font-medium">
              Snippet starts at {clock(range.start)} <span className="font-normal text-muted-foreground">(plays {clock(range.start)} – {clock(range.end)} of {clock(duration)})</span>
              <input type="range" min={0} max={Math.max(0, duration - SNIPPET_SECONDS)} step={1} value={range.start} aria-label="Where the 40-second snippet starts"
                aria-valuetext={`${clock(range.start)} to ${clock(range.end)}`}
                onChange={(event) => { stop(); setStart(Number(event.currentTarget.value)); }} className="mt-2 block w-full accent-primary" />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">Visitors only get these {SNIPPET_SECONDS} seconds; the rest of the track is not uploaded as the preview.</span>
            </label>
          )}
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void listen()}>
            {playing ? <><Pause /> Stop</> : <><Play /> Listen to the snippet</>}
          </Button>
        </div>
      )}
    </div>
  );
}
