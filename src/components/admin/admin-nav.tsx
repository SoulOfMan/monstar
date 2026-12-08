import { Link } from "@tanstack/react-router";
import { sectionGroups, sectionSearch, type SectionCounts, type SectionId } from "./sections";

/** The admin menu: the same list in the side column on wide screens and in the slide-in panel on small ones. */
export function AdminNav({ current, counts, onNavigate }: { current: SectionId; counts: SectionCounts; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin sections" className="grid gap-6">
      {sectionGroups.map(({ group, sections }) => (
        <div key={group || "top"}>
          {group && <p className="mb-2 px-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">{group}</p>}
          <ul className="grid gap-0.5">
            {sections.map((section) => {
              const active = section.id === current;
              const count = counts[section.id];
              return (
                <li key={section.id}>
                  <Link
                    to="/admin"
                    search={sectionSearch(section.id)}
                    {...(onNavigate ? { onClick: onNavigate } : {})}
                    aria-current={active ? "page" : undefined}
                    className={`grid min-h-10 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"}`}
                  >
                    <section.icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{section.label} </span>
                    {count !== undefined && <span className={`text-xs tabular-nums ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{count}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
