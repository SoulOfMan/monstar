import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { entrySchema, exploreDestinations, type EntryKind } from "@/lib/admin-schema";
import { deleteEntry, moveEntry, saveEntry } from "@/lib/admin.functions";
import { tipGroups } from "@/lib/site-content";
import { socialPlatforms } from "@/lib/social-platforms";
import { ConfirmDelete, Field, StatusPill, fieldClass, type AdminEntry } from "./shared";

const copy: Record<EntryKind, { noun: string; intro: string }> = {
  tutorial: { noun: "tutorial", intro: "Step-by-step walkthroughs shown on the Tutorials page." },
  tip: { noun: "tip", intro: "Short advice shown on the Tips page, grouped by topic." },
  motivation: { noun: "quote", intro: "Short reminders shown on the Music motivation page." },
  testimonial: { noun: "testimonial", intro: "Quotes shown in the Testimonials section of the home page." },
  explore: { noun: "tile", intro: "The tiles in the Explore section of the home page, in this order." },
  credit: { noun: "credit", intro: "Artists you have worked with, listed in About and on the Bio page." },
  technique: { noun: "technique", intro: "Your mixing and mastering techniques, shown on the Mixing & Mastering page in this order." },
  social: { noun: "link", intro: "Streaming and social links, shown as icons on the home page and in the footer." },
};
const levels = ["Beginner", "Intermediate", "Advanced"];
const platformName = (id: string | null) => socialPlatforms.find((platform) => platform.id === id)?.name ?? "";
const sectionTitle = (id: string | null) => tipGroups.find((group) => group.id === id)?.title ?? "";
const destinationLabel = (value: string | null) => exploreDestinations.find((item) => item.value === value)?.label ?? "No page chosen";

function summary(kind: EntryKind, entry: AdminEntry) {
  switch (kind) {
    case "tutorial": return `${entry.label ?? "No level"} · ${entry.steps.length} steps${entry.link ? " · has video link" : ""}`;
    case "tip": return `${sectionTitle(entry.section)} · ${entry.body}`;
    case "testimonial": return `${entry.label ? `${entry.label} · ` : ""}${entry.body}`;
    case "explore": return `${entry.body} · opens ${destinationLabel(entry.link)}`;
    case "social": return entry.link ?? "";
    case "credit": return "";
    case "motivation": return entry.body;
    case "technique": return `${entry.label ? `${entry.label} · ` : ""}${entry.body}`;
  }
}

export function EntriesPanel({ kind, entries }: { kind: EntryKind; entries: AdminEntry[] }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const text = copy[kind];
  const topicOrder = (entry: AdminEntry) => tipGroups.findIndex((group) => group.id === entry.section);
  const items = entries.filter((entry) => entry.kind === kind).sort((a, b) => (kind === "tip" ? topicOrder(a) - topicOrder(b) : 0));
  const [editing, setEditing] = useState<AdminEntry | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveEntry);
  const remove = useServerFn(deleteEntry);
  const move = useServerFn(moveEntry);
  const current = editing && editing !== "new" ? editing : null;
  // The public pages read these lists through the router and the query cache, so refresh both.
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin"] }),
    queryClient.invalidateQueries({ queryKey: ["entries", kind] }),
    router.invalidate(),
  ]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => { const raw = form.get(name); return typeof raw === "string" ? raw : ""; };
    const parsed = entrySchema.safeParse({
      ...(current ? { id: current.id } : {}),
      kind,
      section: kind === "tip" ? value("section") : null,
      label: value("label") || null,
      title: kind === "social" ? platformName(value("label")) : value("title"),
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
  const onMove = async (entry: AdminEntry, direction: "up" | "down") => {
    try {
      const result = await move({ data: { id: entry.id, direction } });
      if (!result.ok) toast.error(result.message);
    } catch { toast.error("Could not reorder."); }
    await refresh();
  };
  const input = (name: string, label: string, options: { required?: boolean; hint?: string; type?: string; max?: number } = {}) => (
    <Field label={label} {...(options.hint ? { hint: options.hint } : {})}>
      <input name={name} type={options.type ?? "text"} required={options.required ?? false} maxLength={options.max ?? 160}
        defaultValue={(name === "title" ? current?.title : name === "label" ? current?.label : name === "link" ? current?.link : current?.body) ?? ""} className={fieldClass} />
    </Field>
  );
  const area = (name: string, label: string, rows: number, options: { required?: boolean; hint?: string } = {}) => (
    <Field label={label} {...(options.hint ? { hint: options.hint } : {})}>
      <textarea name={name} rows={rows} required={options.required ?? false} maxLength={2000}
        defaultValue={(name === "steps" ? current?.steps.join("\n") : current?.body) ?? ""} className={fieldClass} />
    </Field>
  );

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
          {items.map((entry, index) => {
            const sameGroup = (other: AdminEntry | undefined) => Boolean(other) && other?.section === entry.section;
            return (
              <li key={entry.id} className="grid gap-3 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <p className="truncate text-lg text-foreground">{entry.title}</p>
                  <p className="truncate text-sm text-muted-foreground">{summary(kind, entry)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill live={entry.published} />
                  <Button variant="ghost" size="icon" disabled={!sameGroup(items[index - 1])} onClick={() => void onMove(entry, "up")} aria-label={`Move ${entry.title} up`}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" disabled={!sameGroup(items[index + 1])} onClick={() => void onMove(entry, "down")} aria-label={`Move ${entry.title} down`}><ArrowDown /></Button>
                  <Button variant="outline" size="sm" onClick={() => { setError(""); setEditing(entry); }} aria-label={`Edit ${entry.title}`}>Edit</Button>
                  <ConfirmDelete name={entry.title} onConfirm={() => void onDelete(entry)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{current ? `Edit ${text.noun}` : `Add ${text.noun}`}</DialogTitle>
            <DialogDescription>{text.intro}</DialogDescription>
          </DialogHeader>
          <form key={current?.id ?? "new"} onSubmit={onSubmit} className="grid gap-5">
            {kind === "tutorial" && (
              <>
                {input("title", "Title", { required: true })}
                <Field label="Level">
                  <select name="label" defaultValue={current?.label ?? "Beginner"} className={fieldClass}>
                    {levels.map((level) => <option key={level} value={level}>{level}</option>)}
                  </select>
                </Field>
                {area("steps", "Steps", 7, { hint: "One step per line." })}
                {input("link", "Video link (optional)", { type: "url", max: 500, hint: "A YouTube or other link, starting with https://" })}
              </>
            )}
            {kind === "tip" && (
              <>
                <Field label="Topic">
                  <select name="section" defaultValue={current?.section ?? "music"} className={fieldClass}>
                    {tipGroups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
                  </select>
                </Field>
                {input("title", "Tip", { required: true })}
                {area("body", "Explanation", 4)}
              </>
            )}
            {kind === "motivation" && (<>{input("title", "Quote", { required: true })}{area("body", "Supporting line", 3)}</>)}
            {kind === "testimonial" && (
              <>
                {area("body", "Quote", 4, { required: true })}
                {input("title", "Name", { required: true })}
                {input("label", "Who they are (optional)", { max: 80, hint: "For example: Artist, Lagos" })}
              </>
            )}
            {kind === "explore" && (
              <>
                {input("title", "Title", { required: true })}
                {input("body", "Short description", { max: 200 })}
                <Field label="Opens">
                  <select name="link" defaultValue={current?.link ?? exploreDestinations[0].value} className={fieldClass}>
                    {exploreDestinations.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </Field>
              </>
            )}
            {kind === "technique" && (
              <>
                {input("title", "Technique", { required: true })}
                {input("label", "Tag (optional)", { max: 80, hint: "For example: Mixing, Mastering or Vocals." })}
                {area("body", "What it does and why you use it", 4)}
                {area("steps", "How you do it (optional)", 6, { hint: "One step per line." })}
              </>
            )}
            {kind === "credit" && input("title", "Artist name", { required: true })}
            {kind === "social" && (
              <>
                <Field label="Platform">
                  <select name="label" defaultValue={current?.label ?? socialPlatforms[0].id} className={fieldClass}>
                    {socialPlatforms.map((platform) => <option key={platform.id} value={platform.id}>{platform.name}</option>)}
                  </select>
                </Field>
                {input("link", "Link", { type: "url", required: true, max: 500, hint: "The full address of your page, starting with https://" })}
              </>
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
