import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { entrySchema, type EntryKind } from "@/lib/admin-schema";
import { deleteEntry, saveEntry } from "@/lib/admin.functions";
import { tipGroups } from "@/lib/site-content";
import { ConfirmDelete, Field, StatusPill, fieldClass, type AdminEntry } from "./shared";

const copy: Record<EntryKind, { noun: string; intro: string; title: string; body: string }> = {
  tutorial: { noun: "tutorial", intro: "Step-by-step walkthroughs shown on the Tutorials page.", title: "Title", body: "" },
  tip: { noun: "tip", intro: "Short advice shown on the Tips page, grouped by topic.", title: "Tip", body: "Explanation" },
  motivation: { noun: "quote", intro: "Short reminders shown on the Music motivation page.", title: "Quote", body: "Supporting line" },
};
const levels = ["Beginner", "Intermediate", "Advanced"];

export function EntriesPanel({ kind, entries }: { kind: EntryKind; entries: AdminEntry[] }) {
  const queryClient = useQueryClient();
  const text = copy[kind];
  const items = entries.filter((entry) => entry.kind === kind);
  const [editing, setEditing] = useState<AdminEntry | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveEntry);
  const remove = useServerFn(deleteEntry);
  const current = editing && editing !== "new" ? editing : null;
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin"] }),
    queryClient.invalidateQueries({ queryKey: ["entries", kind] }),
  ]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => { const raw = form.get(name); return typeof raw === "string" ? raw : ""; };
    const parsed = entrySchema.safeParse({
      ...(current ? { id: current.id } : {}),
      kind,
      section: kind === "tip" ? value("section") : null,
      label: kind === "tutorial" ? value("label") : null,
      title: value("title"),
      body: value("body"),
      steps: value("steps").split("\n").map((step) => step.trim()).filter(Boolean),
      link: value("link"),
      published: form.get("published") === "on",
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the details."); return; }
    setError(""); setBusy(true);
    try {
      const result = await save({ data: parsed.data });
      if (!result.ok) { setError(result.message); return; }
      await refresh();
      toast.success(current ? "Changes saved" : `New ${text.noun} added`);
      setEditing(null);
    } catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };
  const onDelete = async (entry: AdminEntry) => {
    try {
      const result = await remove({ data: { id: entry.id } });
      if (!result.ok) toast.error(result.message); else toast.success("Deleted");
    } catch { toast.error("Could not delete this item."); }
    await refresh();
  };
  const sectionTitle = (id: string | null) => tipGroups.find((group) => group.id === id)?.title ?? "";

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <p className="min-w-0 text-muted-foreground">{text.intro}</p>
        <Button onClick={() => { setError(""); setEditing("new"); }} className="shrink-0 rounded-full">Add {text.noun}</Button>
      </div>
      {items.length === 0 ? (
        <p className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="mt-10 border-t border-border">
          {items.map((entry) => (
            <li key={entry.id} className="grid gap-3 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="truncate text-lg text-foreground">{entry.title}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {kind === "tutorial" && `${entry.label ?? "No level"} · ${entry.steps.length} steps${entry.link ? " · has link" : ""}`}
                  {kind === "tip" && `${sectionTitle(entry.section)} · ${entry.body}`}
                  {kind === "motivation" && entry.body}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusPill live={entry.published} />
                <Button variant="outline" size="sm" onClick={() => { setError(""); setEditing(entry); }} aria-label={`Edit ${entry.title}`}>Edit</Button>
                <ConfirmDelete name={entry.title} onConfirm={() => void onDelete(entry)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current ? `Edit ${text.noun}` : `Add ${text.noun}`}</DialogTitle>
            <DialogDescription>{text.intro}</DialogDescription>
          </DialogHeader>
          <form key={current?.id ?? "new"} onSubmit={onSubmit} className="grid gap-5">
            {kind === "tip" && (
              <Field label="Topic">
                <select name="section" defaultValue={current?.section ?? "music"} className={fieldClass}>
                  {tipGroups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
                </select>
              </Field>
            )}
            <Field label={text.title}><input name="title" required maxLength={160} defaultValue={current?.title ?? ""} className={fieldClass} /></Field>
            {kind === "tutorial" ? (
              <>
                <Field label="Level">
                  <select name="label" defaultValue={current?.label ?? "Beginner"} className={fieldClass}>
                    {levels.map((level) => <option key={level} value={level}>{level}</option>)}
                  </select>
                </Field>
                <Field label="Steps" hint="One step per line.">
                  <textarea name="steps" rows={7} defaultValue={current?.steps.join("\n") ?? ""} className={fieldClass} />
                </Field>
                <Field label="Video link (optional)" hint="A YouTube or other link, starting with https://">
                  <input name="link" type="url" maxLength={500} defaultValue={current?.link ?? ""} className={fieldClass} />
                </Field>
              </>
            ) : (
              <Field label={text.body}><textarea name="body" rows={4} maxLength={2000} defaultValue={current?.body ?? ""} className={fieldClass} /></Field>
            )}
            <label className="flex items-center gap-3 text-sm text-foreground">
              <input name="published" type="checkbox" defaultChecked={current?.published ?? true} className="size-4 accent-primary" />
              Show on the site
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3">
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : `Save ${text.noun}`}</Button>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
