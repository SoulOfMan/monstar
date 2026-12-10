import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MUSIC_BUCKET, MUSIC_MAX_BYTES, fileNameFromPath, heroMusicGroups, musicUploadSchema } from "@/lib/admin-schema";
import { attachMusic, prepareMusicUpload, removeMusic } from "@/lib/admin.functions";
import { SettingsPanel } from "./settings-panel";
import { ConfirmDelete, Field, fieldClass } from "./shared";

export function HeroMusicPanel({ settings }: { settings: Record<string, string> }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const prepare = useServerFn(prepareMusicUpload);
  const attach = useServerFn(attachMusic);
  const remove = useServerFn(removeMusic);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const path = settings["hero_music_path"] ?? "";
  const url = path ? supabase.storage.from(MUSIC_BUCKET).getPublicUrl(path).data.publicUrl : "";
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["admin"] }), router.invalidate()]);

  const onUpload = async () => {
    const file = input.current?.files?.[0];
    if (!file) { setError("Choose an audio file first."); return; }
    const parsed = musicUploadSchema.safeParse({ fileName: file.name });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Choose an audio file."); return; }
    if (file.size > MUSIC_MAX_BYTES) { setError("That file is over 30 MB. Export a smaller MP3 and try again."); return; }
    setError("");
    try {
      setBusy("Uploading…");
      const ticket = await prepare({ data: parsed.data });
      if (!ticket.ok) { setError(ticket.message); return; }
      const upload = await supabase.storage.from(MUSIC_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, file);
      if (upload.error) { setError(`The track could not be uploaded: ${upload.error.message}`); return; }
      const attached = await attach({ data: { path: ticket.path } });
      if (!attached.ok) { setError(attached.message); return; }
      if (input.current) input.current.value = "";
      await refresh();
      toast.success("Home page music updated");
    } catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(""); }
  };
  const onRemove = async () => {
    try {
      const result = await remove();
      if (!result.ok) toast.error(result.message); else toast.success("Music removed");
    } catch { toast.error("Could not remove the music."); }
    await refresh();
  };

  return (
    <div className="grid gap-8">
      <section className="rounded-lg border border-border bg-card p-5 md:p-6">
        <h2 className="text-lg font-semibold text-foreground">Track</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          This track loops quietly on the home page and the coming soon page, with a round sound button in the bottom corner so visitors can mute it. Phones and most browsers only allow sound after the visitor first taps, clicks or presses a key, so the music starts at that moment rather than the instant the page opens.
        </p>
        {path ? (
          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">Current track: {fileNameFromPath(path)}</p>
              <audio controls preload="none" src={url} className="mt-2 w-full max-w-md" />
            </div>
            <ConfirmDelete name="the home page music" onConfirm={onRemove} />
          </div>
        ) : (
          <p className="mt-5 text-sm font-medium text-foreground">No track yet. Both pages stay silent until you upload one.</p>
        )}
        <div className="mt-5 max-w-md">
          <Field label={path ? "Replace the track" : "Upload a track"} hint="MP3, WAV, M4A, AAC, OGG or FLAC, up to 30 MB. An MP3 loads fastest for visitors.">
            <input ref={input} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac" className={fieldClass} />
          </Field>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        <Button type="button" onClick={onUpload} disabled={busy !== ""} className="mt-4 rounded-full">{busy || (path ? "Replace track" : "Upload track")}</Button>
      </section>
      <SettingsPanel settings={settings} groups={heroMusicGroups} intro="Switch the music on or off and name the sound button." saveLabel="Save music settings" />
    </div>
  );
}
