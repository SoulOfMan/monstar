import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { settingsSchema } from "@/lib/admin-schema";
import { saveSettings } from "@/lib/admin.functions";
import { Field, fieldClass } from "./shared";

type SettingField = { key: string; label: string; hint?: string; long?: boolean };

type SettingGroup = { title: string; fields: readonly SettingField[] };

export function SettingsPanel({ settings, groups, intro, saveLabel }: { settings: Record<string, string>; groups: readonly SettingGroup[]; intro: string; saveLabel: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const save = useServerFn(saveSettings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin"] }), router.invalidate()]);
      toast.success("Saved");
    } catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={onSubmit}>
      <p className="text-muted-foreground">{intro}</p>
      {groups.map((group) => (
        <fieldset key={group.title} className="mt-10 border-t border-border pt-6">
          <legend className="font-display float-left mb-6 w-full text-3xl">{group.title}</legend>
          <div className="clear-both grid gap-5 md:grid-cols-2">
            {group.fields.map((field) => (
              <div key={field.key} className={field.long ? "md:col-span-2" : ""}>
                <Field label={field.label} {...(field.hint ? { hint: field.hint } : {})}>
                  {field.long
                    ? <textarea name={field.key} rows={3} maxLength={600} defaultValue={settings[field.key] ?? ""} className={fieldClass} />
                    : <input name={field.key} maxLength={600} defaultValue={settings[field.key] ?? ""} className={fieldClass} />}
                </Field>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      {error && <p role="alert" className="mt-6 text-sm text-destructive">{error}</p>}
      <div className="sticky bottom-0 mt-8 border-t border-border bg-background py-4">
        <Button type="submit" disabled={busy} className="rounded-full">{busy ? "Saving…" : saveLabel}</Button>
      </div>
    </form>
  );
}
