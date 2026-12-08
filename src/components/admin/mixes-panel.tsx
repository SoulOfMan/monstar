import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { MIX_BUCKET, mixEditSchema, mixSlots } from "@/lib/admin-schema";
import { attachMixFile, deleteMix, moveMix, prepareMixUpload, saveMix, setMixPublished } from "@/lib/admin.functions";
import { ConfirmDelete, Field, StatusPill, fieldClass, type AdminMix } from "./shared";

export function MixesPanel({ mixes }: { mixes: AdminMix[] }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminMix | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const save = useServerFn(saveMix);
  const publish = useServerFn(setMixPublished);
  const prepare = useServerFn(prepareMixUpload);
  const attach = useServerFn(attachMixFile);
  const move = useServerFn(moveMix);
  const remove = useServerFn(deleteMix);
  const current = editing && editing !== "new" ? editing : null;
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin"] }),
    queryClient.invalidateQueries({ queryKey: ["mixes"] }),
  ]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const wantsLive = form.get("published") === "on";
    const parsed = mixEditSchema.safeParse({ ...(current ? { id: current.id } : {}), title: form.get("title"), detail: form.get("detail") });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the details."); return; }
    setError("");
    try {
      setBusy("Saving…");
      const saved = await save({ data: parsed.data });
      if (!saved.ok) { setError(saved.message); return; }
      for (const slot of mixSlots) {
        const file = form.get(slot);
        if (!(file instanceof File) || file.size === 0) continue;
        setBusy(`Uploading the ${slot} file…`);
        const ticket = await prepare({ data: { id: saved.id, slot, fileName: file.name } });
        if (!ticket.ok) { setError(ticket.message); await refresh(); return; }
        const upload = await supabase.storage.from(MIX_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, file);
        if (upload.error) { setError(`The ${slot} file could not be uploaded: ${upload.error.message}`); await refresh(); return; }
        const attached = await attach({ data: { id: saved.id, slot, path: ticket.path } });
        if (!attached.ok) { setError(attached.message); await refresh(); return; }
      }
      if (wantsLive !== (current?.published ?? false)) {
        const result = await publish({ data: { id: saved.id, published: wantsLive } });
        if (!result.ok) { setError(`Saved as hidden. ${result.message}`); await refresh(); return; }
      }
      await refresh();
      toast.success(current ? "Track updated" : "Track added");
      setEditing(null);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const toggle = async (item: AdminMix, published: boolean) => {
    try {
      const result = await publish({ data: { id: item.id, published } });
      if (!result.ok) toast.error(result.message);
      else toast.success(published ? "Now showing on the site" : "Hidden from the site");
    } catch { toast.error("Could not update this track."); }
    await refresh();
  };
  const onMove = async (item: AdminMix, direction: "up" | "down") => {
    try {
      const result = await move({ data: { id: item.id, direction } });
      if (!result.ok) toast.error(result.message);
    } catch { toast.error("Could not reorder."); }
    await refresh();
  };
  const onDelete = async (item: AdminMix) => {
    try {
      const result = await remove({ data: { id: item.id } });
      if (!result.ok) toast.error(result.message); else toast.success("Track deleted");
    } catch { toast.error("Could not delete this track."); }
    await refresh();
  };
  const fileField = (slot: "before" | "after", name: string | null) => (
    <Field label={name ? `Replace the ${slot} file` : `${slot === "before" ? "Before" : "After"} file`}
      hint={name ? `Current file: ${name}` : slot === "before" ? "The rough or unmixed version. MP3, WAV, M4A, OGG or FLAC, up to 50 MB." : "The finished mix or master of the same section, the same length."}>
      <input name={slot} type="file" accept="audio/*" className={fieldClass} />
    </Field>
  );

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <p className="min-w-0 text-muted-foreground">Tracks visitors can switch between before and after on the Mixing &amp; Mastering page. A track shows once it has both files and is switched on.</p>
        <Button onClick={() => { setError(""); setEditing("new"); }} className="shrink-0 rounded-full">Add track</Button>
      </div>
      {mixes.length === 0 ? (
        <p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="mt-10 border-t border-border">
          {mixes.map((item, index) => (
            <li key={item.id} className="grid gap-3 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="truncate text-lg text-foreground">{item.title}</p>
                <p className="truncate text-sm text-muted-foreground">Before: {item.beforeName ?? "no file yet"} · After: {item.afterName ?? "no file yet"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill live={item.published} />
                <Switch checked={item.published} onCheckedChange={(value) => void toggle(item, value)} aria-label={`Show ${item.title} on the site`} />
                <Button variant="ghost" size="icon" disabled={index === 0} onClick={() => void onMove(item, "up")} aria-label={`Move ${item.title} up`}><ArrowUp /></Button>
                <Button variant="ghost" size="icon" disabled={index === mixes.length - 1} onClick={() => void onMove(item, "down")} aria-label={`Move ${item.title} down`}><ArrowDown /></Button>
                <Button variant="outline" size="sm" onClick={() => { setError(""); setEditing(item); }} aria-label={`Edit ${item.title}`}>Edit</Button>
                <ConfirmDelete name={item.title} onConfirm={() => void onDelete(item)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current ? "Edit track" : "Add track"}</DialogTitle>
            <DialogDescription>Upload the same part of the song twice: before and after your work.</DialogDescription>
          </DialogHeader>
          <form key={current?.id ?? "new"} onSubmit={onSubmit} className="grid gap-5">
            <Field label="Track title"><input name="title" required maxLength={160} defaultValue={current?.title ?? ""} className={fieldClass} /></Field>
            <Field label="What you did (optional)" hint="For example: vocal clean-up, low-end control and a louder, wider master.">
              <textarea name="detail" rows={3} maxLength={600} defaultValue={current?.detail ?? ""} className={fieldClass} />
            </Field>
            {fileField("before", current?.beforeName ?? null)}
            {fileField("after", current?.afterName ?? null)}
            <label className="flex items-center gap-3 text-sm text-foreground">
              <input name="published" type="checkbox" defaultChecked={current?.published ?? true} className="size-4 accent-primary" />
              Show on the site
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3">
              <Button type="submit" disabled={Boolean(busy)}>{busy || "Save track"}</Button>
              <Button type="button" variant="ghost" disabled={Boolean(busy)} onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
