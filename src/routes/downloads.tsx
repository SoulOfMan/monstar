import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { downloadCategories } from "@/lib/site-content";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listDownloads, unlockDownload } from "@/lib/community.functions";
import { useServerFn } from "@tanstack/react-start";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { downloadSchema } from "@/lib/community-schema";

const downloadsQuery = queryOptions({ queryKey: ['downloads'], queryFn: () => listDownloads() });

export const Route = createFileRoute("/downloads")({
  loader: ({ context }) => context.queryClient.ensureQueryData(downloadsQuery),
  head: ({ matches }) => pageHead(matches, "downloads"),
  component: Downloads,
});

function Downloads() {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const { data: resources } = useSuspenseQuery(downloadsQuery);
  const categories = downloadCategories.map(category => ({ ...category, items: resources.filter(item => item.category === category.id) }));
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [url, setUrl] = useState<string | null>(null);
  const unlock = useServerFn(unlockDownload);
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = downloadSchema.safeParse({ ...Object.fromEntries(new FormData(event.currentTarget)), resourceId: selected });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your details.'); return; }
    setError(''); setPending(true); setUrl(null);
    try {
      const result = await unlock({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, 'download') } });
      if (result.ok) setUrl(result.url);
      else setError('reason' in result && result.reason === 'check' ? 'The spam check did not pass. Turn off any ad blocker, reload the page and try again.' : 'This download is unavailable. Please try again later.');
    } catch { setError('Unable to prepare your download. Please try again.'); }
    finally { setPending(false); }
  };
  return (
    <PageShell
      eyebrow="Free downloads"
      title="Downloads"
      intro={text("downloads_intro")}
    >
      <nav aria-label="Download categories" className="mx-auto flex max-w-6xl flex-wrap gap-3 px-6 md:px-12">
        {categories.map((c) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary"
          >
            {c.title}
          </a>
        ))}
      </nav>
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-12">
        {categories.map((c) => (
          <section
            key={c.id}
            id={c.id}
            className="grid scroll-mt-8 gap-6 border-t border-border py-12 md:grid-cols-[1fr_1.4fr]"
          >
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-primary">{c.audience}</p>
              <h2 className="font-display mt-3 text-5xl">{c.title}</h2>
              <p className="mt-4 text-muted-foreground">{text(`downloads_${c.id}_description`)}</p>
            </div>
            {c.items.length === 0 ? (
              <div className="self-center rounded-lg border border-dashed border-border p-8 text-muted-foreground">
                <p>Coming soon — the first {c.title.toLowerCase()} are on the way.</p>
                <Link to="/join" className="mt-3 inline-block text-primary hover:underline">
                  Join the list →
                </Link>
              </div>
            ) : (
              <ul>
                {c.items.map((item) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-lg text-foreground">{item.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{item.detail}</p>
                    </div>
                    <Button
                      onClick={() => { setSelected(item.id); setUrl(null); setError(''); }}
                      className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
                    >
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {selected && <div className="mx-auto max-w-3xl px-6 pb-20 md:px-12">
        <h2 className="font-display text-4xl">Get your free download</h2>
        <p className="mt-3 text-muted-foreground">Leave your name and email to download and join MonStar updates.</p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-5">
          <label>Full name<input name="name" required maxLength={100} autoComplete="name" className="mt-2 w-full rounded-md border border-input bg-card px-4 py-3" /></label>
          <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" className="mt-2 w-full rounded-md border border-input bg-card px-4 py-3" /></label>
          <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div className="flex gap-3"><Button disabled={pending} type="submit">{pending ? 'Preparing…' : 'Unlock download'}</Button><Button variant="ghost" type="button" onClick={() => setSelected(null)}>Cancel</Button></div>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          {url && <div role="status"><p className="mb-3">Your download is ready.</p><Button asChild><a href={url}>Save file</a></Button></div>}
        </form>
      </div>}
      {text("donate_button") && (
        <section aria-labelledby="donate-heading" className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
          <div className="grid gap-6 rounded-lg border border-border bg-card p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
            <div className="min-w-0">
              <h2 id="donate-heading" className="font-display text-4xl md:text-5xl">{text("donate_heading")}</h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">{text("donate_text")}</p>
            </div>
            {/^https?:\/\//i.test(text("donate_url")) ? (
              <Button asChild size="lg" className="rounded-full"><a href={text("donate_url")} target="_blank" rel="noopener"><Heart /> {text("donate_button")}</a></Button>
            ) : (
              <Button size="lg" className="rounded-full" onClick={() => toast(text("donate_soon"), { position: "top-center" })}><Heart /> {text("donate_button")}</Button>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
