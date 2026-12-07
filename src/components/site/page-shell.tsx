import type { ReactNode } from "react";
import { SiteBrand, SiteFooter, SiteNav } from "./site-nav";

export function PageShell({
  eyebrow,
  title,
  intro,
  children,
  stage,
  lead,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
  /** A full-screen backdrop (such as a map) shown edge to edge behind the header and heading. */
  stage?: ReactNode;
  /** Extra line shown under the intro. */
  lead?: ReactNode;
}) {
  if (stage) {
    // The header lets clicks through to the stage except on its links. The heading panel takes touches itself,
    // so on a phone the page can be scrolled from it while the stage keeps its own gestures.
    return (
      <div className="min-h-screen bg-background text-foreground">
        <main>
          <section className="page-stage relative h-svh min-h-[480px] w-full overflow-hidden">
            <div className="absolute inset-0">{stage}</div>
            <header data-stage-header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 bg-linear-to-b from-background via-background/70 to-transparent px-6 pb-10 pt-5 md:flex-row md:items-center md:justify-between md:gap-6 md:px-12">
              <div className="pointer-events-auto shrink-0"><SiteBrand /></div>
              <div className="pointer-events-auto min-w-0"><SiteNav wrap /></div>
            </header>
            {/* A compact panel, so the backdrop stays clear and usable around it; swiping it scrolls the page. */}
            <div data-stage-panel className="absolute bottom-12 left-3 right-3 z-10 rounded-lg border border-border bg-background/85 p-5 backdrop-blur-sm sm:left-6 sm:right-auto sm:max-w-md md:left-12 md:p-6">
              <p className="mb-2 text-xs uppercase tracking-[0.35em] text-primary">{eyebrow}</p>
              <h1 className="font-display text-4xl leading-[0.9] md:text-5xl">{title}</h1>
              <p className="mt-3 text-sm text-foreground/80 md:text-base">{intro}</p>
              {lead}
            </div>
          </section>
          {children}
        </main>
        <SiteFooter />
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex flex-col gap-3 border-b border-border px-6 py-5 md:flex-row md:items-center md:justify-between md:px-12">
        <SiteBrand />
        <SiteNav />
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-6 pb-12 pt-20 md:px-12 md:pt-28">
          <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">{eyebrow}</p>
          <h1 className="font-display text-6xl leading-[0.9] md:text-8xl">{title}</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{intro}</p>
        </section>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
