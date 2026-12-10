import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navLinks } from "@/lib/site-content";
import { useLocked, useSite } from "@/lib/site-query";
import { SocialLinks } from "./social-links";
import { Donation } from "./donation";

export function SiteBrand() {
  return (
    <Link to="/" className="font-display text-2xl tracking-wide">
      MON<span className="text-primary">★</span>STAR
    </Link>
  );
}

const resourceLinks = navLinks.filter((l) => l.group === "resources");
const pageLinks = navLinks.filter((l) => l.group === "pages" && l.to !== "/join");

/** The one menu for every page: links in a row on wide screens, a slide-in panel on phones and tablets. */
export function SiteNav({ tone = "page" }: { tone?: "page" | "hero" }) {
  const [open, setOpen] = useState(false);
  const locked = useLocked();
  const link = tone === "hero" ? "hero-nav-link" : "site-nav-link";
  const join = tone === "hero" ? "hero-nav-link hero-join" : "site-nav-link site-nav-join";
  const panelLink = "rounded-md px-3 py-3 text-base hover:bg-muted";
  // Before launch the other pages are closed, so the menu would only lead back to the countdown.
  if (locked) return null;
  return (
    <nav aria-label="Main" className="flex shrink-0 items-center gap-1 lg:gap-2">
      <div className="hidden items-center gap-1 lg:flex lg:gap-2">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={link}>
              Resources
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={12} className="w-48 bg-background text-foreground">
            {resourceLinks.map((l) => (
              <DropdownMenuItem key={l.to} asChild className="py-3">
                <Link to={l.to}>{l.label}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {pageLinks.map((l) => (
          <Button key={l.to} asChild variant="ghost" className={link}>
            <Link to={l.to} activeProps={{ "aria-current": "page" }}>{l.label}</Link>
          </Button>
        ))}
      </div>
      <Button asChild variant="ghost" className={join}>
        <Link to="/join">Join</Link>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" className={`${link} lg:hidden`} aria-label="Open menu">
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[min(20rem,85vw)] overflow-y-auto bg-background text-foreground">
          <SheetHeader className="pb-5 text-left">
            <SheetTitle className="font-display text-2xl tracking-wide">Menu</SheetTitle>
          </SheetHeader>
          <div className="-mx-3 flex flex-col pb-8">
            <p className="px-3 pb-1 text-xs uppercase tracking-[0.3em] text-muted-foreground">Resources</p>
            {resourceLinks.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={panelLink} activeProps={{ className: "text-primary" }}>
                {l.label}
              </Link>
            ))}
            <div className="my-3 border-t border-border" />
            {[...pageLinks, ...navLinks.filter((l) => l.to === "/join")].map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={panelLink} activeProps={{ className: "text-primary" }}>
                {l.label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}

export function SiteFooter() {
  const { text } = useSite();
  const locked = useLocked();
  return (
    <footer className="flex flex-col flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-8 text-sm text-muted-foreground md:flex-row md:px-12">
      <span>{text("footer_text")}</span>
      <SocialLinks />
      <Donation compact />
      {!locked && (
        <div className="flex flex-wrap justify-center gap-x-6">
          {navLinks.map((l) => (
            <Link key={l.to} to={l.to} className="inline-flex min-h-11 items-center hover:text-primary">
              {l.label}
            </Link>
          ))}
        </div>
      )}
      {text("footer_credit") && (
        <p className="w-full text-center text-xs md:order-last">
          {/^https?:\/\//i.test(text("footer_credit_url")) ? (
            <a href={text("footer_credit_url")} target="_blank" rel="noopener" className="hover:text-primary">
              {text("footer_credit")}
            </a>
          ) : (
            text("footer_credit")
          )}
        </p>
      )}
    </footer>
  );
}
