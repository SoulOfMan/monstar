import type { ReactNode } from "react";
import type { getAdminData } from "@/lib/admin.functions";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export type AdminData = Extract<Awaited<ReturnType<typeof getAdminData>>, { allowed: true }>;
export type AdminDownload = AdminData["downloads"][number];
export type AdminEntry = AdminData["entries"][number];
export type AdminMix = AdminData["mixes"][number];
export type ActionResult = { ok: true } | { ok: false; message: string };

export const fieldClass = "mt-2 w-full rounded-md border border-input bg-background px-4 py-3 text-base text-foreground";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-muted-foreground">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs">{hint}</span>}
    </label>
  );
}

export function StatusPill({ live }: { live: boolean }) {
  return (
    <span className={`rounded-full border px-3 py-1 text-xs uppercase tracking-[0.15em] ${live ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
      {live ? "On site" : "Hidden"}
    </span>
  );
}

export function ConfirmDelete({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Delete ${name}`}>Delete</Button>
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
