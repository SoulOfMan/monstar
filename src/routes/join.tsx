import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import type { z } from "zod";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { confirmJoin, requestJoinCode } from "@/lib/community.functions";
import { confirmSchema, signupSchema } from "@/lib/community-schema";
import { fill } from "@/lib/email";
import { RESEND_SECONDS } from "@/lib/join-code";
import { countryNames } from "@/lib/countries";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";

export const Route = createFileRoute("/join")({
  head: ({ matches }) => pageHead(matches, "join"),
  component: Join,
});

const field =
  "mt-2 w-full rounded-md border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring";

type Details = z.infer<typeof signupSchema>;
const failed = 'Something went wrong. Please try again.';

function Join() {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const [step, setStep] = useState<'form' | 'code' | 'done'>('form');
  const [details, setDetails] = useState<Details | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const request = useServerFn(requestJoinCode);
  const confirm = useServerFn(confirmJoin);

  // Counts down the pause before another code can be asked for.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const sendCode = async (data: Details) => {
    setError('');
    setPending(true);
    try {
      const result = await request({ data: { ...data, captchaToken: await captchaToken(captchaSiteKey, 'join') } });
      if (!result.ok) {
        setError(result.reason === 'unavailable' ? 'Joining is not available right now. Please try again later.'
          : result.reason === 'check' ? 'The spam check did not pass. Turn off any ad blocker, reload the page and try again.'
          : 'We could not send your code. Please try again.');
        return;
      }
      setDetails(data);
      setStep('code');
      setWait(RESEND_SECONDS);
    } catch { setError(failed); }
    finally { setPending(false); }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({ ...Object.fromEntries(form), audience: form.get('role'), onMap: form.get('onMap') === 'on' });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your details.'); return; }
    void sendCode(parsed.data);
  };

  const onConfirm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!details) return;
    const parsed = confirmSchema.safeParse({ email: details.email, code: new FormData(e.currentTarget).get('code') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Enter the 6-digit code.'); return; }
    setError('');
    setPending(true);
    try {
      const result = await confirm({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, 'join') } });
      if (result.ok) setStep('done');
      else if (result.reason === 'expired') setError('That code has expired or was tried too many times. Send a new code.');
      else if (result.reason === 'invalid') setError('That code is not right. Check the email and try again.');
      else if (result.reason === 'check') setError('The spam check did not pass. Turn off any ad blocker, reload the page and try again.');
      else setError(failed);
    } catch { setError(failed); }
    finally { setPending(false); }
  };

  if (step !== 'form' && details) {
    return (
      <PageShell eyebrow="Community" title="Join" intro={text("join_intro")}>
        <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12"><div className="max-w-xl">
          {step === 'done' ? (
            <p role="status" className="rounded-md border border-border bg-card p-6 text-lg text-foreground">{text("join_done")}</p>
          ) : (
            <form onSubmit={onConfirm} className="border-t border-border pt-12">
              <label className="block text-foreground">
                {fill(text("join_code_text"), { email: details.email })}
                <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus
                  className={`${field} text-center font-mono text-2xl tracking-[0.5em]`} />
              </label>
              <Button type="submit" disabled={pending} className="mt-6 h-12 rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground">
                {pending ? 'Checking…' : text("join_code_button")}
              </Button>
              {error && <p role="alert" className="mt-6 text-destructive">{error}</p>}
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <button type="button" disabled={pending || wait > 0} onClick={() => void sendCode(details)}
                  className="min-h-11 text-primary underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline">
                  {text("join_code_resend")}{wait > 0 ? ` (${wait}s)` : ''}
                </button>
                <button type="button" disabled={pending} onClick={() => { setStep('form'); setError(''); }}
                  className="min-h-11 text-muted-foreground underline-offset-4 hover:underline">
                  {text("join_code_change")}
                </button>
              </div>
            </form>
          )}
        </div></div>
      </PageShell>
    );
  }

  return (
    <PageShell
      eyebrow="Community"
      title="Join"
      intro={text("join_intro")}
    >
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <form onSubmit={onSubmit} className="grid max-w-3xl gap-6 border-t border-border pt-12 sm:grid-cols-2">
          <label className="text-sm text-muted-foreground">
            Full name
            <input name="name" defaultValue={details?.name ?? ""} required maxLength={100} autoComplete="name" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Email
            <input name="email" defaultValue={details?.email ?? ""} type="email" required maxLength={254} autoComplete="email" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            I am a
            <select name="role" required defaultValue={details?.audience ?? ""} className={field}>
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
            <input name="phone" defaultValue={details?.phone ?? ""} type="tel" autoComplete="tel" className={field} />
          </label>
          <label className="text-sm text-muted-foreground">
            Country
            <select name="country" defaultValue={details?.country ?? ""} autoComplete="country-name" className={field}>
              <option value="">Choose your country</option>
              {countryNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-muted-foreground">
            Instagram or other social link
            <input name="social" defaultValue={details?.social ?? ""} placeholder="@yourname" className={field} />
          </label>
          <div className="sm:col-span-2">
            <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
            <label className="mb-5 flex items-start gap-3 text-sm text-foreground">
              <input name="onMap" type="checkbox" defaultChecked={details?.onMap ?? true} className="mt-0.5 size-4 accent-primary" />
              <span>Put my city on the fan map <span className="text-muted-foreground">— only your city and country are shown, never your name.</span></span>
            </label>
            <p className="mb-5 text-sm text-muted-foreground">By joining, you agree to receive MonStar updates. Phone, country and social link are optional.</p>
            <Button
              type="submit"
              disabled={pending}
              className="h-12 rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground transition-transform hover:scale-105"
            >
              {pending ? 'Sending your code…' : 'Join the list'}
            </Button>
            {error && <p role="alert" className="mt-6 text-destructive">{error}</p>}
          </div>
        </form>
      </div>
    </PageShell>
  );
}
