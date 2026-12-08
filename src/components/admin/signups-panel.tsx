import { useState } from "react";
import { Chips, EmptyState, NoMatches, SearchBox, plural, type AdminData } from "./shared";

type Person = AdminData["signups"][number];

export function SignupsPanel({ signups, total }: { signups: AdminData["signups"]; total: number }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const roles = [...new Set(signups.map((person) => person.audience).filter((value): value is NonNullable<Person["audience"]> => Boolean(value)))].sort();
  const needle = query.trim().toLowerCase();
  const shown = signups.filter((person) =>
    (role === "all" || person.audience === role) &&
    (needle === "" || `${person.name} ${person.email} ${person.country ?? ""} ${person.social ?? ""} ${person.phone ?? ""}`.toLowerCase().includes(needle)));
  const options = [{ id: "all", label: "Everyone", count: signups.length }, ...roles.map((value) => ({ id: value, label: `${value}s`, count: signups.filter((person) => person.audience === value).length }))];
  const email = (person: Person) => <a href={`mailto:${person.email}`} className="break-all text-foreground underline underline-offset-4 hover:no-underline">{person.email}</a>;

  if (total === 0) return <EmptyState>Nobody has joined yet. People appear here when they fill in the Join page or unlock a download.</EmptyState>;
  return (
    <div>
      <p className="max-w-2xl text-muted-foreground">
        {plural(total, "person has", "people have")} joined through the Join page or a download.
        {total > signups.length && ` Showing the latest ${signups.length}.`}
      </p>
      <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,20rem)_auto] md:items-center md:justify-between">
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name, email or country" />
        {roles.length > 0 && <Chips label="Role" value={role} options={options} onChange={setRole} />}
      </div>
      <div className="mt-6">
        {shown.length === 0 && <NoMatches onClear={() => { setQuery(""); setRole("all"); }} />}
        {shown.length > 0 && (
          <>
            <ul className="grid gap-2 lg:hidden">
              {shown.map((person) => (
                <li key={person.id} className="rounded-lg border border-border bg-card px-4 py-3 text-sm">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <p className="truncate font-medium text-foreground">{person.name}</p>
                    <p className="tabular-nums text-muted-foreground">{person.created_at.slice(0, 10)}</p>
                  </div>
                  <p className="mt-1">{email(person)}</p>
                  <p className="mt-1 text-muted-foreground">
                    {[person.audience, person.country, person.phone, person.social].filter(Boolean).join(" · ") || "No other details"}
                    {person.captcha_score !== null && ` · human score ${person.captcha_score}`}
                  </p>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-lg border border-border bg-card lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <tr>{["Name", "Email", "Role", "Country", "Phone", "Social", "Human score", "Joined"].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {shown.map((person) => (
                    <tr key={person.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium text-foreground">{person.name}</td>
                      <td className="px-4 py-3">{email(person)}</td>
                      <td className="px-4 py-3">{person.audience ?? "—"}</td>
                      <td className="px-4 py-3">{person.country || "—"}</td>
                      <td className="px-4 py-3">{person.phone || "—"}</td>
                      <td className="px-4 py-3">{person.social || "—"}</td>
                      <td className="px-4 py-3 tabular-nums">{person.captcha_score ?? "—"}</td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">{person.created_at.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
