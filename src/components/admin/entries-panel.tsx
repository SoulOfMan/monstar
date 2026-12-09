import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { entrySchema, exploreDestinations, type EntryKind } from "@/lib/admin-schema";
import { deleteEntry, lookupSpotifyArtist, moveEntry, saveEntry } from "@/lib/admin.functions";
import { spotifyArtistId, spotifyReleaseUrl } from "@/lib/spotify";
import { tipGroups } from "@/lib/site-content";
import { socialPlatforms } from "@/lib/social-platforms";
import { ConfirmDelete, EmptyState, Field, ListToolbar, LiveSwitch, NoMatches, fieldClass, rowClass, useListFilter, type AdminEntry } from "./shared";

const copy: Record<EntryKind, { noun: string; intro: string }> = {
  tutorial: { noun: "tutorial", intro: "Step-by-step walkthroughs shown on the Tutorials page." },
  tip: { noun: "tip", intro: "Short advice shown on the Tips page, grouped by topic." },
  motivation: { noun: "quote", intro: "Short reminders shown on the Music motivation page." },
  testimonial: { noun: "testimonial", intro: "Quotes shown in the Testimonials section of the home page." },
  explore: { noun: "tile", intro: "The tiles in the Explore section of the home page, in this order." },
  credit: { noun: "credit", intro: "Artists you have worked with, listed in About and on the Bio page." },
  release: { noun: "release", intro: "Your songs, EPs and albums on Spotify, shown in the Releases section of the home page in this order." },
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
    case "credit": return entry.link ? "Spotify linked" : "No Spotify link yet";
    case "release": return `${entry.label ? `${entry.label} · ` : ""}${entry.link ? "Spotify linked" : "No Spotify link"}`;
    case "motivation": return entry.body;
    case "technique": return `${entry.label ? `${entry.label} · ` : ""}${entry.body}`;
  }
}

function Avatar({ src, name, className, square = false }: { src: string | null; name: string; className: string; square?: boolean }) {
  const shape = square ? "rounded-md" : "rounded-full";
  return src
    ? <img src={src} alt="" width={96} height={96} loading="lazy" decoding="async" className={`shrink-0 bg-muted object-cover ${shape} ${className}`} />
    : <span aria-hidden="true" className={`grid shrink-0 place-items-center bg-muted font-semibold text-muted-foreground ${shape} ${className}`}>{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}

const spotifyCopy = {
  credit: {
    valid: (link: string) => spotifyArtistId(link) !== null, picture: "photo", found: "the artist", wrong: "Paste the link to the artist's Spotify page.",
    idle: "Add a Spotify link below to show the artist's photo.", linkLabel: "Spotify artist link (optional)", placeholder: "https://open.spotify.com/artist/…",
    hint: "Open the artist on Spotify, choose Share, then Copy link to artist. The photo is fetched for you.", nameLabel: "Artist name",
  },
  release: {
    valid: (link: string) => spotifyReleaseUrl(link) !== null, picture: "cover", found: "the release", wrong: "Paste the link to a song, EP or album on Spotify.",
    idle: "Paste the Spotify link below to fetch the cover and title.", linkLabel: "Spotify link", placeholder: "https://open.spotify.com/album/…",
    hint: "Open the song, EP or album on Spotify, choose Share, then Copy link. The cover and title are fetched for you.", nameLabel: "Title",
  },
} as const;

/** Name plus a Spotify link; pasting the link looks up the picture (and the name, when the name box is empty). */
function SpotifyFields({ kind, entry }: { kind: "credit" | "release"; entry: AdminEntry | null }) {
  const lookup = useServerFn(lookupSpotifyArtist);
  const words = spotifyCopy[kind];
  const [name, setName] = useState(entry?.title ?? "");
  const [link, setLink] = useState(entry?.link ?? "");
  const [photo, setPhoto] = useState(entry?.image_url ?? null);
  const [status, setStatus] = useState("");
  const saved = entry?.link ?? "";
  useEffect(() => {
    const value = link.trim();
    if (value === saved) { setPhoto(entry?.image_url ?? null); setStatus(""); return; }
    if (value === "") { setPhoto(null); setStatus(""); return; }
    if (!words.valid(value)) { setPhoto(null); setStatus(words.wrong); return; }
    let stale = false;
    setStatus(`Getting the ${words.picture} from Spotify…`);
    const timer = setTimeout(() => {
      lookup({ data: { link: value, kind } }).then((result) => {
        if (stale) return;
        if (!result.ok) { setPhoto(null); setStatus(result.message); return; }
        setPhoto(result.image);
        setStatus(`Found ${result.name || words.found} on Spotify.`);
        if (result.name) setName((current) => current.trim() || result.name);
      }).catch(() => { if (!stale) { setPhoto(null); setStatus("Could not reach Spotify. Try again."); } });
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [link, saved, entry?.image_url, lookup, kind, words]);
  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar src={photo} name={name} className="size-20 text-2xl" square={kind === "release"} />
        <p role="status" className="min-w-0 text-sm text-muted-foreground">
          {status || (photo ? `${kind === "release" ? "Cover" : "Photo"} from Spotify.` : words.idle)}
        </p>
      </div>
      <Field label={words.linkLabel} hint={words.hint}>
        <input name="link" type="url" inputMode="url" required={kind === "release"} maxLength={500} placeholder={words.placeholder} value={link} onChange={(event) => setLink(event.target.value)} className={fieldClass} />
      </Field>
      <Field label={words.nameLabel}>
        <input name="title" type="text" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
      </Field>
      {kind === "release" && (
        <Field label="Type and year (optional)" hint="For example: Single · 2025">
          <input name="label" type="text" maxLength={80} defaultValue={entry?.label ?? ""} className={fieldClass} />
        </Field>
      )}
    </>
  );
}

export function EntriesPanel({ kind, entries }: { kind: EntryKind; entries: AdminEntry[] }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const text = copy[kind];
  const topicOrder = (entry: AdminEntry) => tipGroups.findIndex((group) => group.id === entry.section);
  const items = entries.filter((entry) => entry.kind === kind).sort((a, b) => (kind === "tip" ? topicOrder(a) - topicOrder(b) : 0));
  const filter = useListFilter(items, (entry) => `${entry.title} ${entry.label ?? ""} ${entry.body ?? ""}`, (entry) => entry.published);
  // Tips are listed under their topic; every other list is one group.
  const groups = kind === "tip"
    ? tipGroups.map((group) => ({ title: group.title, items: filter.shown.filter((entry) => entry.section === group.id) })).filter((group) => group.items.length > 0)
    : [{ title: "", items: filter.shown }];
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
  const onToggle = async (entry: AdminEntry, published: boolean) => {
    const parsed = entrySchema.safeParse({ ...entry, body: entry.body ?? "", link: entry.link ?? "", published });
    if (!parsed.success) { toast.error("Open this item and save it once before changing whether it shows."); return; }
    try {
      const result = await save({ data: parsed.data });
      if (!result.ok) toast.error(result.message); else toast.success(published ? "Now showing on the site" : "Hidden from the site");
    } catch { toast.error("Could not update this item."); }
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

  const add = <Button onClick={() => { setError(""); setEditing("new"); }} className="rounded-full"><Plus /> Add {text.noun}</Button>;
  return (
    <div>
      <ListToolbar filter={filter} intro={text.intro} placeholder={`Search ${text.noun}s`} action={add} />
      {filter.filtering && items.length > 1 && <p className="mt-4 text-xs text-muted-foreground">Clear the search and filter to change the order.</p>}
      <div className="mt-6 grid gap-8">
        {items.length === 0 && <EmptyState action={add}>No {text.noun}s yet. Add the first one and it appears on the site straight away.</EmptyState>}
        {items.length > 0 && filter.shown.length === 0 && <NoMatches onClear={filter.clear} />}
        {groups.map((group) => (
          <section key={group.title || "all"} {...(group.title ? { "aria-label": group.title } : {})}>
            {group.title && <h3 className="mb-3 text-sm font-semibold text-foreground">{group.title} <span className="font-normal text-muted-foreground">({group.items.length})</span></h3>}
            <ul className="grid gap-2">
              {group.items.map((entry, index) => {
                const canMove = (other: AdminEntry | undefined) => !filter.filtering && other !== undefined;
                const detail = summary(kind, entry);
                return (
                  <li key={entry.id} className={rowClass}>
                    <div className="flex min-w-0 items-center gap-3">
                      {(kind === "credit" || kind === "release") && <Avatar src={entry.image_url} name={entry.title} className="size-11 text-sm" square={kind === "release"} />}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{entry.title}</p>
                        {detail && <p className="truncate text-sm text-muted-foreground">{detail}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <LiveSwitch live={entry.published} name={entry.title} onChange={(value) => void onToggle(entry, value)} />
                      <Button variant="ghost" size="icon" disabled={!canMove(group.items[index - 1])} onClick={() => void onMove(entry, "up")} aria-label={`Move ${entry.title} up`}><ArrowUp /></Button>
                      <Button variant="ghost" size="icon" disabled={!canMove(group.items[index + 1])} onClick={() => void onMove(entry, "down")} aria-label={`Move ${entry.title} down`}><ArrowDown /></Button>
                      <Button variant="outline" size="sm" onClick={() => { setError(""); setEditing(entry); }} aria-label={`Edit ${entry.title}`}>Edit</Button>
                      <ConfirmDelete name={entry.title} onConfirm={() => void onDelete(entry)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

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
            {(kind === "credit" || kind === "release") && <SpotifyFields key={current?.id ?? "new"} kind={kind} entry={current} />}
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
