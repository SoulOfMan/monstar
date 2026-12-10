import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { DOWNLOAD_BUCKET, PREVIEW_BUCKET, PREVIEW_MAX_BYTES, THUMBNAIL_BUCKET, THUMBNAIL_MAX_BYTES, canHavePreview, downloadEditSchema, isPreviewName, isThumbnailName } from "@/lib/admin-schema";
import { attachDownloadFile, attachPreview, attachThumbnail, preparePreviewUpload, removePreview, deleteDownload, prepareDownloadUpload, prepareThumbnailUpload, removeThumbnail, saveDownload, setDownloadPublished } from "@/lib/admin.functions";
import { downloadCategories } from "@/lib/site-content";
import { SNIPPET_SOURCE_MAX_BYTES, cutSnippet } from "@/lib/preview-snippet";
import { PreviewSnippetField, type SnippetChoice } from "./preview-snippet-field";
import { ConfirmDelete, EmptyState, Field, ListToolbar, LiveSwitch, NoMatches, fieldClass, plural, rowClass, useListFilter, type AdminDownload } from "./shared";

export function DownloadsPanel({ downloads }: { downloads: AdminDownload[] }) {
  const queryClient = useQueryClient();
  const filter = useListFilter(downloads, (item) => `${item.title} ${item.detail ?? ""} ${item.fileName ?? ""}`, (item) => item.published);
  const [editing, setEditing] = useState<AdminDownload | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const save = useServerFn(saveDownload);
  const publish = useServerFn(setDownloadPublished);
  const prepare = useServerFn(prepareDownloadUpload);
  const attach = useServerFn(attachDownloadFile);
  const remove = useServerFn(deleteDownload);
  const prepareThumb = useServerFn(prepareThumbnailUpload);
  const attachThumb = useServerFn(attachThumbnail);
  const clearThumb = useServerFn(removeThumbnail);
  const preparePrev = useServerFn(preparePreviewUpload);
  const attachPrev = useServerFn(attachPreview);
  const clearPrev = useServerFn(removePreview);
  // The preview box only shows for types that can have one, so the chosen type is tracked while editing.
  const [kind, setKind] = useState("beats");
  // The chosen preview track and where its 40-second snippet starts; the field clears it when it leaves the form.
  const snippet = useRef<SnippetChoice | null>(null);
  const openEditor = (item: AdminDownload | "new") => { setError(""); setKind(item === "new" ? "beats" : item.category); setEditing(item); };

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin"] }),
    queryClient.invalidateQueries({ queryKey: ["downloads"] }),
  ]);
  const current = editing && editing !== "new" ? editing : null;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    const picture = form.get("thumbnail");
    const hasPicture = picture instanceof File && picture.size > 0;
    const chosen = canHavePreview(kind) ? snippet.current : null;
    const hasClip = chosen !== null && chosen.file.size > 0;
    const wantsLive = form.get("published") === "on";
    const parsed = downloadEditSchema.safeParse({
      ...(current ? { id: current.id } : {}),
      category: form.get("category"), title: form.get("title"), detail: form.get("detail"), description: form.get("description"),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the details."); return; }
    if (hasPicture && !isThumbnailName(picture.name)) { setError("Choose a JPG, PNG or WebP picture."); return; }
    if (hasPicture && picture.size > THUMBNAIL_MAX_BYTES) { setError("The picture is too large. Use one under 5 MB."); return; }
    if (hasClip && !isPreviewName(chosen.file.name)) { setError("Choose an audio file (MP3, WAV, M4A, AAC, OGG or FLAC) for the preview."); return; }
    if (hasClip && chosen.file.size > SNIPPET_SOURCE_MAX_BYTES) { setError("That track is too large to cut a preview from. Use one under 200 MB."); return; }
    setError("");
    try {
      let clip: File | null = null;
      if (hasClip) {
        setBusy("Preparing preview…");
        clip = await cutSnippet(chosen.file, chosen.start);
        if (!clip) { setError("The preview track could not be read in this browser. Try an MP3 or WAV file."); return; }
        if (clip.size > PREVIEW_MAX_BYTES) { setError("The preview is too large. Use a clip under 20 MB."); return; }
      }
      setBusy("Saving…");
      const saved = await save({ data: parsed.data });
      if (!saved.ok) { setError(saved.message); return; }
      if (file instanceof File && file.size > 0) {
        setBusy("Uploading file…");
        const ticket = await prepare({ data: { id: saved.id, fileName: file.name } });
        if (!ticket.ok) { setError(ticket.message); await refresh(); return; }
        const upload = await supabase.storage.from(DOWNLOAD_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, file);
        if (upload.error) { setError(`The file could not be uploaded: ${upload.error.message}`); await refresh(); return; }
        const attached = await attach({ data: { id: saved.id, path: ticket.path } });
        if (!attached.ok) { setError(attached.message); await refresh(); return; }
      }
      if (hasPicture) {
        setBusy("Uploading picture…");
        const ticket = await prepareThumb({ data: { id: saved.id, fileName: picture.name } });
        if (!ticket.ok) { setError(ticket.message); await refresh(); return; }
        const upload = await supabase.storage.from(THUMBNAIL_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, picture);
        if (upload.error) { setError(`The picture could not be uploaded: ${upload.error.message}`); await refresh(); return; }
        const attached = await attachThumb({ data: { id: saved.id, path: ticket.path } });
        if (!attached.ok) { setError(attached.message); await refresh(); return; }
      } else if (current?.thumbnailUrl && form.get("removeThumbnail") === "on") {
        const cleared = await clearThumb({ data: { id: saved.id } });
        if (!cleared.ok) { setError(cleared.message); await refresh(); return; }
      }
      if (clip) {
        setBusy("Uploading preview…");
        const ticket = await preparePrev({ data: { id: saved.id, fileName: clip.name } });
        if (!ticket.ok) { setError(ticket.message); await refresh(); return; }
        const upload = await supabase.storage.from(PREVIEW_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, clip);
        if (upload.error) { setError(`The preview could not be uploaded: ${upload.error.message}`); await refresh(); return; }
        const attached = await attachPrev({ data: { id: saved.id, path: ticket.path } });
        if (!attached.ok) { setError(attached.message); await refresh(); return; }
      } else if (current?.previewName && (form.get("removePreview") === "on" || !canHavePreview(kind))) {
        const cleared = await clearPrev({ data: { id: saved.id } });
        if (!cleared.ok) { setError(cleared.message); await refresh(); return; }
      }
      if (wantsLive !== (current?.published ?? false)) {
        const result = await publish({ data: { id: saved.id, published: wantsLive } });
        if (!result.ok) { setError(`Saved as hidden. ${result.message}`); await refresh(); return; }
      }
      await refresh();
      toast.success(current ? "Download updated" : "Download added");
      setEditing(null);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const toggle = async (item: AdminDownload, published: boolean) => {
    try {
      const result = await publish({ data: { id: item.id, published } });
      if (!result.ok) toast.error(result.message);
      else toast.success(published ? "Now showing on the site" : "Hidden from the site");
    } catch { toast.error("Could not update this download."); }
    await refresh();
  };
  const onDelete = async (item: AdminDownload) => {
    try {
      const result = await remove({ data: { id: item.id } });
      if (!result.ok) toast.error(result.message); else toast.success("Download deleted");
    } catch { toast.error("Could not delete this download."); }
    await refresh();
  };

  const add = <Button onClick={() => openEditor("new")} className="rounded-full"><Plus /> Add download</Button>;
  return (
    <div>
      <ListToolbar filter={filter} placeholder="Search downloads" action={add}
        intro="Beats, packs, samples and presets. A download shows on the site once it has a file and is switched on." />
      <div className="mt-6 grid gap-8">
        {downloads.length === 0 && <EmptyState action={add}>No downloads yet. Add one, attach its file and switch it on.</EmptyState>}
        {downloads.length > 0 && filter.shown.length === 0 && <NoMatches onClear={filter.clear} />}
        {downloadCategories.map((category) => {
          const items = filter.shown.filter((item) => item.category === category.id);
          if (items.length === 0 && (filter.filtering || downloads.length === 0)) return null;
          return (
            <section key={category.id} aria-label={category.title}>
              <h3 className="mb-3 text-sm font-semibold text-foreground">{category.title} <span className="font-normal text-muted-foreground">({items.length})</span></h3>
              {items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">Nothing in {category.title.toLowerCase()} yet.</p>
              ) : (
                <ul className="grid gap-2">
                  {items.map((item) => (
                    <li key={item.id} className={rowClass}>
                      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                        {item.thumbnailUrl
                          ? <img src={item.thumbnailUrl} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-md border border-border object-cover" />
                          : <div className="size-12 shrink-0 rounded-md border border-dashed border-border bg-muted" aria-hidden="true" />}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{item.title}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {item.fileName ?? <span className="font-medium text-destructive">No file yet</span>} · {item.thumbnailUrl ? "Has picture" : "No picture"} ·{canHavePreview(item.category) ? ` ${item.previewName ? "Has preview" : "No preview"} ·` : ""} {plural(item.downloadCount, "download")}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <LiveSwitch live={item.published} name={item.title} onChange={(value) => void toggle(item, value)} />
                        <Button variant="outline" size="sm" onClick={() => openEditor(item)} aria-label={`Edit ${item.title}`}>Edit</Button>
                        <ConfirmDelete name={item.title} onConfirm={() => void onDelete(item)} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current ? "Edit download" : "Add download"}</DialogTitle>
            <DialogDescription>Each download gets its own page with its picture and description. Members confirm their email to get the file.</DialogDescription>
          </DialogHeader>
          <form key={current?.id ?? "new"} onSubmit={onSubmit} className="grid gap-5">
            <Field label="Type">
              <select name="category" value={kind} onChange={(event) => setKind(event.target.value)} className={fieldClass}>
                {downloadCategories.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}
              </select>
            </Field>
            <Field label="Title"><input name="title" required maxLength={160} defaultValue={current?.title ?? ""} className={fieldClass} /></Field>
            <Field label="Short description" hint="For example: 102 BPM · A minor, or 40 drum one-shots.">
              <input name="detail" maxLength={300} defaultValue={current?.detail ?? ""} className={fieldClass} />
            </Field>
            <Field label="Full description" hint="Shown on the download's own page. Say what is inside and how it can be used.">
              <textarea name="description" rows={5} maxLength={4000} defaultValue={current?.description ?? ""} className={fieldClass} />
            </Field>
            <Field label={current?.thumbnailUrl ? "Replace picture" : "Picture (thumbnail)"} hint="Square JPG, PNG or WebP, up to 5 MB. Shown in the list and on the download's page.">
              {current?.thumbnailUrl && <img src={current.thumbnailUrl} alt="Current picture" width={96} height={96} className="mt-2 size-24 rounded-md border border-border object-cover" />}
              <input name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" className={fieldClass} />
            </Field>
            {current?.thumbnailUrl && (
              <label className="flex items-center gap-3 text-sm text-foreground">
                <input name="removeThumbnail" type="checkbox" className="size-4 accent-primary" />
                Remove the current picture
              </label>
            )}
            {canHavePreview(kind) && (
              <PreviewSnippetField label={current?.previewName ? "Replace preview audio" : "Preview audio"}
                hint={current?.previewName ? `Current preview: ${current.previewName}. Choose a track to replace it.` : "Optional. Choose the track, then pick which 40 seconds anyone can play on the download's page."}
                onChange={(choice) => { snippet.current = choice; }} />
            )}
            {canHavePreview(kind) && current?.previewName && (
              <label className="flex items-center gap-3 text-sm text-foreground">
                <input name="removePreview" type="checkbox" className="size-4 accent-primary" />
                Remove the current preview
              </label>
            )}
            <Field label={current?.fileName ? "Replace file" : "File"} hint={current?.fileName ? `Current file: ${current.fileName}` : "Audio file or zip."}>
              <input name="file" type="file" className={fieldClass} />
            </Field>
            <label className="flex items-center gap-3 text-sm text-foreground">
              <input name="published" type="checkbox" defaultChecked={current?.published ?? true} className="size-4 accent-primary" />
              Show on the site
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3">
              <Button type="submit" disabled={Boolean(busy)}>{busy || "Save download"}</Button>
              <Button type="button" variant="ghost" disabled={Boolean(busy)} onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
