import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/lib/site-query";

/** Every donation placement opens the site's Donate page, which holds the owner-managed payment link. */
export function Donation({ compact = false }: { compact?: boolean }) {
  const { text } = useSite();
  const url = text("donate_url");
  if (!text("donate_button") || !/^https?:\/\//i.test(url)) return null;
  const button = (
    <Button asChild variant={compact ? "outline" : "default"} size={compact ? "sm" : "lg"} className="shrink-0 rounded-full">
      <Link to="/donate"><Heart aria-hidden="true" /> {text("donate_button")}</Link>
    </Button>
  );
  if (compact) return button;
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
      <div className="grid gap-6 border-t border-border pt-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0">
          <h2 className="font-display text-4xl md:text-5xl">{text("donate_heading")}</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">{text("donate_text")}</p>
        </div>
        {button}
      </div>
    </section>
  );
}