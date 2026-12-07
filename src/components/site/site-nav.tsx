import { Link } from "@tanstack/react-router";
import { navLinks } from "@/lib/site-content";
import { useSite } from "@/lib/site-query";
import { SocialLinks } from "./social-links";

export function SiteBrand() {
  return (
    <Link to="/" className="font-display text-2xl tracking-wide">
      MON<span className="text-primary">★</span>STAR
    </Link>
  );
}

/** `wrap` lays the links over several rows instead of a sideways-scrolling strip, so none is hidden. */
export function SiteNav({ wrap = false }: { wrap?: boolean }) {
  return (
    <nav
      aria-label="Main"
      className={
        wrap
          ? "flex flex-wrap gap-x-5 gap-y-1 text-xs uppercase tracking-[0.2em] text-foreground/80 md:justify-end md:gap-x-8 md:text-sm"
          : "-mx-1 flex max-w-full gap-6 overflow-x-auto px-1 text-xs uppercase tracking-[0.2em] text-foreground/80 md:gap-8 md:text-sm"
      }
    >
      {navLinks.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="shrink-0 py-1 hover:text-primary"
          activeProps={{ className: "text-primary" }}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteFooter() {
  const { text } = useSite();
  return (
    <footer className="flex flex-col items-center justify-between gap-4 border-t border-border px-6 py-8 text-sm text-muted-foreground md:flex-row md:px-12">
      <span>{text("footer_text")}</span>
      <SocialLinks />
      <div className="flex flex-wrap justify-center gap-6">
        {navLinks.map((l) => (
          <Link key={l.to} to={l.to} className="hover:text-primary">
            {l.label}
          </Link>
        ))}
      </div>
    </footer>
  );
}
