import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { rateDownload } from "@/lib/community.functions";
import { captchaToken } from "@/lib/captcha-client";
import { RATING_MAX, ratingAverage, ratingSchema } from "@/lib/download-rating";
import { fill } from "@/lib/email";
import { useSite } from "@/lib/site-query";

const steps = Array.from({ length: RATING_MAX }, (_, index) => index + 1);

/** Read-only stars for an average; renders nothing until a download has been rated. */
export function RatingStars({ sum, count, className = "" }: { sum: number; count: number; className?: string }) {
  const average = ratingAverage(sum, count);
  if (average === null) return null;
  return (
    <span className={`inline-flex items-center gap-2 text-sm text-muted-foreground ${className}`}>
      <span className="flex text-primary" role="img" aria-label={`${average} / ${RATING_MAX}`}>
        {steps.map((step) => <Star key={step} className={`size-4 ${step <= Math.round(average) ? "fill-current" : "opacity-40"}`} aria-hidden="true" />)}
      </span>
      <span>{average.toFixed(1)} ({count})</span>
    </span>
  );
}

function deviceId() {
  const key = "monstar-device";
  let id = localStorage.getItem(key);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(key, id); }
  return id;
}

/** Lets any visitor give a download one to five stars; one rating per device, which they can change. */
export function DownloadRating({ resource }: { resource: { id: string; ratingCount: number; ratingSum: number } }) {
  const { text, captchaSiteKey } = useSite();
  const client = useQueryClient();
  const rate = useServerFn(rateDownload);
  const [totals, setTotals] = useState({ count: resource.ratingCount, sum: resource.ratingSum });
  const [mine, setMine] = useState(0);
  const [hover, setHover] = useState(0);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<"" | "thanks" | "error">("");
  const storageKey = `monstar-rating-${resource.id}`;
  useEffect(() => {
    try { setMine(Number(localStorage.getItem(storageKey)) || 0); } catch { /* private browsing: rating still works */ }
  }, [storageKey]);
  const average = ratingAverage(totals.sum, totals.count);
  const choose = async (stars: number) => {
    if (pending) return;
    setPending(true); setNote("");
    try {
      const parsed = ratingSchema.parse({ resourceId: resource.id, stars, device: deviceId() });
      const result = await rate({ data: { ...parsed, captchaToken: await captchaToken(captchaSiteKey, "rate") } });
      if (!result.ok) { setNote("error"); return; }
      setTotals({ count: result.ratingCount, sum: result.ratingSum });
      setMine(stars); setNote("thanks");
      localStorage.setItem(storageKey, String(stars));
      void client.invalidateQueries({ queryKey: ["downloads"] });
    } catch { setNote("error"); }
    finally { setPending(false); }
  };
  const shown = hover || mine;
  return (
    <section aria-labelledby="download-rating" className="mt-10 border-t border-border pt-8">
      <h2 id="download-rating" className="text-sm uppercase tracking-[0.3em] text-primary">{text("downloads_rating_heading")}</h2>
      <div role="radiogroup" aria-labelledby="download-rating" className="mt-4 flex gap-1" onMouseLeave={() => setHover(0)}>
        {steps.map((step) => (
          <button key={step} type="button" role="radio" aria-checked={mine === step} aria-label={`${step} / ${RATING_MAX}`} disabled={pending}
            onClick={() => choose(step)} onMouseEnter={() => setHover(step)} onFocus={() => setHover(step)} onBlur={() => setHover(0)}
            className="rounded-md p-1.5 text-primary transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
            <Star className={`size-8 ${step <= shown ? "fill-current" : "opacity-50"}`} aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground" data-testid="rating-summary">
        {average === null ? text("downloads_rating_none") : fill(text("downloads_rating_summary"), { average: average.toFixed(1), count: String(totals.count) })}
      </p>
      {note && <p role={note === "error" ? "alert" : "status"} className={`mt-2 text-sm ${note === "error" ? "text-destructive" : "text-foreground"}`}>{text(`downloads_rating_${note}`)}</p>}
    </section>
  );
}
