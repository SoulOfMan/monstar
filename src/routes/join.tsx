import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { joinCommunity } from "@/lib/community.functions";
import { signupSchema } from "@/lib/community-schema";
import { countryNames } from "@/lib/countries";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";

export const Route = createFileRoute("/join")({
  head: ({ matches }) => pageHead(matches, "join"),
  component: Join,
});

const field =
  "mt-2 w-full rounded-md border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring";

function Join() {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const submit = useServerFn(joinCommunity);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({ ...Object.fromEntries(form), audience: form.get('role'), onMap: form.get('onMap') === 'on' });
    setSent(false);
    setError('');
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your details.'); return; }
    setPending(true);
    try {
      const result = await submit({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, 'join') } });
      if (result.ok) setSent(true);
      else setError('Your details could not be saved. Please try again.');
    } catch { setError('Your details could not be saved. Please try again.'); }
    finally { setPending(false); }
  };

  return (
    <PageShell
      eyebrow="Community"
      title="Join"
      intro={text("join_intro")}
    >
      <div className="mx-auto max-w-3xl px-6 pb-24 md:px-12">
        <form onSubmit={onSubmit} className="grid gap-6 border-t border-border pt-12 sm:grid-cols-2">
          <label className="text-sm text-muted-foreground">
            Full name
            <input name="name" required maxLength={100} autoComplete="name" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            I am a
            <select name="role" required defaultValue="" className={field}>
              <option value="" disabled>
                Choose one
              </option>
              <option>Artist</option>
              <option>Producer</option>
              <option>Fan</option>
            </select>
          </label>
          <label className="text-sm text-muted-foreground">
            Phone
            <input name="phone" type="tel" autoComplete="tel" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Country
            <select name="country" defaultValue="" autoComplete="country-name" className={field}>
              <option value="">Choose your country</option>
              {countryNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-muted-foreground">
            Instagram or other social link
            <input name="social" placeholder="@yourname" className={field} />
          </label>
          <div className="sm:col-span-2">
            <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
            <label className="mb-5 flex items-start gap-3 text-sm text-foreground">
              <input name="onMap" type="checkbox" defaultChecked className="mt-0.5 size-4 accent-primary" />
              <span>Put my city on the fan map <span className="text-muted-foreground">— only your city and country are shown, never your name.</span></span>
            </label>
            <p className="mb-5 text-sm text-muted-foreground">By joining, you agree to receive MonStar updates. Phone, country and social link are optional.</p>
            <Button
              type="submit"
              disabled={pending || sent}
              className="rounded-full bg-primary px-10 py-4 text-lg font-medium text-primary-foreground transition-transform hover:scale-105"
            >
              {pending ? 'Saving…' : sent ? 'Joined' : 'Join the list'}
            </Button>
            {error && <p role="alert" className="mt-6 text-destructive">{error}</p>}
            {sent && (
              <p role="status" className="mt-6 rounded-md border border-border bg-card p-4 text-muted-foreground">
                Thanks for joining the MonStar community. You’re on the list!
              </p>
            )}
          </div>
        </form>
      </div>
    </PageShell>
  );
}
