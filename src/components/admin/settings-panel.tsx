import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { settingsSchema } from "@/lib/admin-schema";
import { saveSettings } from "@/lib/admin.functions";
import { Chips, EmptyState, Field, SearchBox, fieldClass } from "./shared";

type SettingField = { key: string; label: string; hint?: string; long?: boolean; ideal?: number; kind?: "switch" | "date" };
type SettingGroup = { title: string; fields: readonly SettingField[] };

// The saved moment shown in the admin's own time zone, and back again.
const toLocal = (iso: string) => {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";
};
const toIso = (local: string) => {
  const at = Date.parse(local);
  return Number.isFinite(at) ? new Date(at).toISOString() : "";
};

/** A switch or a date picker. The saved value travels in a hidden box, so an off switch is saved as off. */
function SettingControl({ field, initial }: { field: SettingField; initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <input type="hidden" name={field.key} value={value} />
      {field.kind === "switch" ? (
        <label className="flex items-start gap-3 text-sm font-medium text-foreground">
          <input type="checkbox" checked={value === "on"} onChange={(event) => setValue(event.target.checked ? "on" : "")} className="mt-0.5 size-5 shrink-0 accent-primary" />
          <span>{field.label}{field.hint && <span className="mt-1 block text-xs font-normal text-muted-foreground">{field.hint}</span>}</span>
        </label>
      ) : (
        <Field label={field.label} {...(field.hint ? { hint: field.hint } : {})}>
          <input type="datetime-local" value={toLocal(value)} onChange={(event) => setValue(toIso(event.target.value))} className={fieldClass} />
        </Field>
      )}
    </div>
  );
}

function SettingInput({ field, initial }: { field: SettingField; initial: string }) {
  const [length, setLength] = useState(initial.length);
  const props = { name: field.key, maxLength: 600, defaultValue: initial, className: fieldClass, onChange: (event: { target: { value: string } }) => setLength(event.target.value.length) };
  return (
    <Field label={field.label} {...(field.hint ? { hint: field.hint } : {})}>
      {field.long ? <textarea rows={3} {...props} /> : <input {...props} />}
      {field.ideal !== undefined && (
        <span className={`mt-1 block text-xs font-normal tabular-nums ${length > field.ideal ? "text-destructive" : "text-muted-foreground"}`}>{length} of about {field.ideal} characters</span>
      )}
    </Field>
  );
}

export function SettingsPanel({ settings, groups, intro, saveLabel }: { settings: Record<string, string>; groups: readonly SettingGroup[]; intro: string; saveLabel: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const save = useServerFn(saveSettings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [active, setActive] = useState(groups[0]?.title ?? "");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  // Every box stays in the form (hidden ones included) so one Save covers all of them.
  const matches = (group: SettingGroup, field: SettingField) =>
    needle === "" ? group.title === active : `${group.title} ${field.label} ${settings[field.key] ?? ""}`.toLowerCase().includes(needle);
  const anyMatch = groups.some((group) => group.fields.some((field) => matches(group, field)));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Record<string, string> = {};
    for (const [key, raw] of form.entries()) if (typeof raw === "string") values[key] = raw;
    const parsed = settingsSchema.safeParse({ values });
    if (!parsed.success) { setError("Some text is too long. Keep each box under 600 characters."); return; }
    setError(""); setBusy(true);
    try {
      const result = await save({ data: parsed.data });
      if (!result.ok) { setError(result.message); return; }
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin"] }), queryClient.invalidateQueries({ queryKey: ["launch"] }), router.invalidate()]);
      setDirty(false);
      toast.success("Saved");
    } catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <p className="max-w-2xl text-muted-foreground">{intro}</p>
      <div className="mt-5 grid gap-3">
        <div className="max-w-sm"><SearchBox value={query} onChange={setQuery} placeholder="Find a piece of text" /></div>
        {needle === "" && <Chips label="Part of the site" value={active} options={groups.map((group) => ({ id: group.title, label: group.title }))} onChange={setActive} />}
      </div>
      <form onSubmit={onSubmit} onChange={() => setDirty(true)} className="mt-6">
        {!anyMatch && <EmptyState action={<Button type="button" variant="outline" size="sm" onClick={() => setQuery("")}>Clear search</Button>}>No text matches “{query}”.</EmptyState>}
        <div className="grid gap-6">
          {groups.map((group) => {
            const visible = group.fields.some((field) => matches(group, field));
            return (
              <fieldset key={group.title} hidden={!visible} className="rounded-lg border border-border bg-card p-5 md:p-6">
                <legend className="float-left mb-5 w-full text-lg font-semibold text-foreground">{group.title}</legend>
                <div className="clear-both grid gap-5 md:grid-cols-2">
                  {group.fields.map((field) => (
                    <div key={field.key} hidden={!matches(group, field)} className={field.long ? "md:col-span-2" : ""}>
                      {field.kind ? <SettingControl field={field} initial={settings[field.key] ?? ""} /> : <SettingInput field={field} initial={settings[field.key] ?? ""} />}
                    </div>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>
        {error && <p role="alert" className="mt-6 text-sm text-destructive">{error}</p>}
        <div className="sticky bottom-0 z-10 -mx-2 mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t border-border bg-background px-2 py-3">
          <p className="min-w-0 text-sm text-muted-foreground" aria-live="polite">{dirty ? "You have changes that are not saved yet." : "Everything is saved."}</p>
          <Button type="submit" disabled={busy || !dirty} className="shrink-0 rounded-full">{busy ? "Saving…" : saveLabel}</Button>
        </div>
      </form>
    </div>
  );
}
