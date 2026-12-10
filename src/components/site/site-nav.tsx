import { useEffect, useState, type RefObject } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, Download, Flame, GraduationCap, Lightbulb, Menu, X, type LucideIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHeaderVisibility } from "@/hooks/use-header-visibility";
import { navLinks } from "@/lib/site-content";
import { useLocked, useSite } from "@/lib/site-query";
import { Donation } from "./donation";
import { SocialLinks } from "./social-links";

export function SiteBrand() {
  return (
    <Link to="/" className="font-display flex min-h-11 items-center text-2xl tracking-wide">
      MON<span className="text-primary">★</span>STAR
    </Link>
  );
}

const resourceLinks = navLinks.filter((l) => l.group === "resources");
const pageLinks = navLinks.filter((l) => l.group === "pages" && l.to !== "/join");
const joinLink = navLinks.find((l) => l.to === "/join");

// Icons are structure, not wording, so they live here beside the links they mark.
const resourceIcons: Record<string, LucideIcon> = {
  "/downloads": Download,
  "/tutorials": GraduationCap,
  "/tips": Lightbulb,
  "/motivation": Flame,
};

const onPath = (pathname: string, to: string) => pathname === to || pathname.startsWith(`${to}/`);

/**
 * The one menu for every page. From tablet width up the links sit in a row, with Resources as a drop-down;
 * on phones a button opens a full-screen menu with large links, the Join button and the social links.
 */
export function SiteNav({ tone = "page" }: { tone?: "page" | "hero" }) {
  const [open, setOpen] = useState(false);
  const locked = useLocked();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Before launch the other pages are closed, so the menu would only lead back to the countdown.
  if (locked) return null;
  const resourcesActive = resourceLinks.some((l) => onPath(pathname, l.to));
  return (
    <nav aria-label="Main" data-tone={tone} className="flex shrink-0 items-center gap-1 lg:gap-2">
      <div className="hidden items-center gap-1 md:flex lg:gap-2">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger className="nav-link group" data-active={resourcesActive || undefined}>
            Resources
            <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={10} className="w-60 rounded-xl border-border bg-background/95 p-2 text-foreground shadow-2xl backdrop-blur-md">
            {resourceLinks.map((l) => {
              const Icon = resourceIcons[l.to] ?? Download;
              return (
                <DropdownMenuItem key={l.to} asChild className="gap-3 rounded-lg px-2 py-2 text-[15px] font-medium">
                  <Link to={l.to} aria-current={onPath(pathname, l.to) ? "page" : undefined} className="aria-[current=page]:bg-accent">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-foreground/80"><Icon className="size-4" aria-hidden="true" /></span>
                    {l.label}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        {pageLinks.map((l) => (
          <Link key={l.to} to={l.to} className="nav-link" aria-current={onPath(pathname, l.to) ? "page" : undefined}>{l.label}</Link>
        ))}
      </div>
      {joinLink && <Link to={joinLink.to} className="nav-join" aria-current={onPath(pathname, joinLink.to) ? "page" : undefined}>{joinLink.label}</Link>}
      <MobileMenu open={open} onOpenChange={setOpen} pathname={pathname} />
    </nav>
  );
}

function MobileMenu({ open, onOpenChange, pathname }: { open: boolean; onOpenChange: (open: boolean) => void; pathname: string }) {
  const close = () => onOpenChange(false);
  const item = "mobile-menu-link";
  const renderLink = (l: { to: string; label: string }) => (
    <li key={l.to}>
      <Link to={l.to} onClick={close} className={item} aria-current={onPath(pathname, l.to) ? "page" : undefined}>
        {l.label}
        <span className="mobile-menu-dot" aria-hidden="true" />
      </Link>
    </li>
  );
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger className="nav-menu-button md:hidden" aria-label="Open menu">
        <Menu aria-hidden="true" className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="mobile-menu fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-3 motion-reduce:animate-none">
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <SiteBrand />
            <Dialog.Close className="nav-menu-button" aria-label="Close menu">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 sm:px-6">
            <div className="grid gap-x-10 sm:grid-cols-2">
              <ul className="mobile-menu-group">{resourceLinks.map(renderLink)}</ul>
              <ul className="mobile-menu-group mt-6 sm:mt-0">{pageLinks.map(renderLink)}</ul>
            </div>
          </div>
          <div className="mobile-menu-footer border-t border-border px-4 pt-5 sm:px-6">
            {joinLink && <Link to={joinLink.to} onClick={close} className="nav-join nav-join-block" aria-current={onPath(pathname, joinLink.to) ? "page" : undefined}>{joinLink.label}</Link>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <SocialLinks />
              <Donation compact />
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * The header for every inner page: a frosted bar that stays with the visitor, slides away while they read
 * down the page and returns the moment they scroll up. With `after`, it is a floating bar that appears only
 * once that element has scrolled past (the home page uses it after the hero, which has its own header).
 */
export function SiteHeader({ after }: { after?: RefObject<HTMLElement | null> }) {
  const [past, setPast] = useState(!after);
  useEffect(() => {
    const target = after?.current;
    if (!after || !target) return;
    const update = () => setPast(target.getBoundingClientRect().bottom <= 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [after]);
  const { hidden, reveal } = useHeaderVisibility(past);
  const gone = !past || hidden;
  return (
    <header
      data-site-header
      data-hidden={gone || undefined}
      inert={!past}
      onFocusCapture={reveal}
      onPointerEnter={reveal}
      className={`site-header ${after ? "site-header-floating" : ""} flex items-center justify-between gap-3 px-4 sm:px-6 md:px-12`}
    >
      <SiteBrand />
      <SiteNav />
    </header>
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
