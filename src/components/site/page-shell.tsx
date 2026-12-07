import type { ReactNode } from "react";
import { SiteBrand, SiteFooter, SiteNav } from "./site-nav";

export function PageShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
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
