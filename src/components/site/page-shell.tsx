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
    // The overlays let clicks through to the stage; only the header links catch them.
    return (
      <div className="min-h-screen bg-background text-foreground">
        <main>
          <section className="page-stage relative h-svh min-h-[560px] w-full overflow-hidden">
            <div className="absolute inset-0">{stage}</div>
            <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-3 bg-linear-to-b from-background via-background/70 to-transparent px-6 pb-16 pt-5 md:flex-row md:items-center md:justify-between md:px-12">
              <div className="pointer-events-auto"><SiteBrand /></div>
              <div className="pointer-events-auto max-w-full"><SiteNav /></div>
            </header>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-background via-background/75 to-transparent px-6 pb-10 pt-32 md:px-12 md:pb-14">
              <p className="mb-3 text-sm uppercase tracking-[0.35em] text-primary">{eyebrow}</p>
              <h1 className="font-display text-6xl leading-[0.9] md:text-8xl">{title}</h1>
              <p className="mt-4 max-w-2xl text-base text-foreground/80 md:text-lg">{intro}</p>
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
