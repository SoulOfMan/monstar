import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import type { getAdminData } from "@/lib/admin.functions";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export type AdminData = Extract<Awaited<ReturnType<typeof getAdminData>>, { allowed: true }>;
export type AdminDownload = AdminData["downloads"][number];
export type AdminEntry = AdminData["entries"][number];
export type AdminMix = AdminData["mixes"][number];
export type ActionResult = { ok: true } | { ok: false; message: string };

export const fieldClass = "mt-2 w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-base text-foreground";
export const rowClass = "grid gap-3 rounded-lg border border-border bg-card px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center";
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-foreground">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** One control for "is this on the site": the switch changes it, the words say which way it is. */
export function LiveSwitch({ live, name, onChange }: { live: boolean; name: string; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Switch checked={live} onCheckedChange={onChange} aria-label={`Show ${name} on the site`} />
      <span className={`w-12 ${live ? "font-medium text-foreground" : ""}`}>{live ? "On site" : "Hidden"}</span>
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block min-w-0">
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}
        className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground" />
    </label>
  );
}

export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { id: T; label: string; count?: number }[]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button key={option.id} type="button" aria-pressed={active} onClick={() => onChange(option.id)}
            className={`min-h-9 cursor-pointer rounded-full border px-3 text-sm transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent"}`}>
            {option.label}{option.count !== undefined && " "}{option.count !== undefined && <span className="ml-0.5 text-xs tabular-nums opacity-70">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

type Status = "all" | "live" | "hidden";
/** Search and on-site/hidden filtering shared by every list in the admin. */
export function useListFilter<T>(items: T[], text: (item: T) => string, isLive: (item: T) => boolean) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const needle = query.trim().toLowerCase();
  const live = items.filter(isLive).length;
  return {
    query, setQuery, status, setStatus,
    shown: items.filter((item) => (status === "all" || isLive(item) === (status === "live")) && (needle === "" || text(item).toLowerCase().includes(needle))),
    filtering: needle !== "" || status !== "all",
    clear: () => { setQuery(""); setStatus("all"); },
    options: [{ id: "all", label: "All", count: items.length }, { id: "live", label: "On site", count: live }, { id: "hidden", label: "Hidden", count: items.length - live }] as const,
  };
}

export function ListToolbar({ filter, placeholder, intro, action }: { filter: ReturnType<typeof useListFilter>; placeholder: string; intro: string; action: ReactNode }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <p className="min-w-0 max-w-2xl text-muted-foreground">{intro}</p>
        <div className="shrink-0">{action}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,20rem)_auto] md:items-center md:justify-between">
        <SearchBox value={filter.query} onChange={filter.setQuery} placeholder={placeholder} />
        <Chips label="Show" value={filter.status} options={filter.options} onChange={filter.setStatus} />
      </div>
    </div>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3 rounded-lg border border-dashed border-border px-5 py-8 text-sm text-muted-foreground">
      <p>{children}</p>
      {action}
    </div>
  );
}

export function NoMatches({ onClear }: { onClear: () => void }) {
  return <EmptyState action={<Button variant="outline" size="sm" onClick={onClear}>Clear search and filters</Button>}>Nothing matches your search or filter.</EmptyState>;
}

export function ConfirmDelete({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Delete ${name}`}>Delete</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>This removes it from the site for good and cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
