import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { PageShell } from "@/components/site/page-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";

export const Route = createFileRoute("/donate")({
  head: ({ matches }) => pageHead(matches, "donate", { title: "Donate | MonStar", description: "Support MonStar with a donation. Your gift keeps new beats, packs and tutorials coming." }),
  component: Donate,
});

/** Support page: the owner's message and one button to the payment link, which opens on the payment provider's own page. */
function Donate() {
  const { text } = useSite();
  const url = text("donate_url");
  const live = /^https?:\/\//i.test(url) && text("donate_button");
  return (
    <PageShell eyebrow="Support" title={text("donate_heading") || "Donate"} intro={text("donate_text")}>
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <div className="max-w-3xl border-t border-border pt-10">
          {live ? (
            <>
              <Button asChild size="lg" className="h-14 w-full rounded-full px-10 text-lg sm:w-auto">
                <a href={url} target="_blank" rel="noopener noreferrer"><Heart aria-hidden="true" /> {text("donate_button")}</a>
              </Button>
              <p className="mt-5 text-sm text-muted-foreground">The payment opens in a new tab on Paystack, where you choose the amount.</p>
            </>
          ) : (
            <p className="max-w-xl text-lg text-muted-foreground">{text("donate_soon")}</p>
          )}
        </div>
      </div>
    </PageShell>
  );
}
