import { useEffect, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { requestDownloadOtp, confirmDownloadOtp } from '@/lib/community.functions';
import { downloadSchema, downloadConfirmSchema } from '@/lib/community-schema';
import { useSite } from '@/lib/site-query';
import { captchaToken } from '@/lib/captcha-client';
import { RESEND_SECONDS } from '@/lib/join-code';
import { fill } from '@/lib/email';

export function DownloadGate({ resource, onCancel }: { resource: { id: string; title: string }; onCancel: () => void }) {
  const { text, captchaSiteKey } = useSite();
  const t = (key: string) => text(`downloads_otp_${key}`);
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [needsJoin, setNeedsJoin] = useState(false);
  const [wait, setWait] = useState(0);
  const [url, setUrl] = useState('');
  const request = useServerFn(requestDownloadOtp);
  const confirm = useServerFn(confirmDownloadOtp);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const fail = (reason: string) => { setError(t(`error_${reason}`)); setNeedsJoin(reason === 'member'); };
  const send = async () => {
    const parsed = downloadSchema.safeParse({ email, resourceId: resource.id });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? t('error_failed')); return; }
    setError(''); setNeedsJoin(false); setPending(true);
    try {
      const result = await request({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, 'download') } });
      if (!result.ok) { fail(result.reason); return; }
      setEmail(parsed.data.email); setStep('code'); setWait(RESEND_SECONDS);
    } catch { fail('failed'); }
    finally { setPending(false); }
  };
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === 'email') { await send(); return; }
    const parsed = downloadConfirmSchema.safeParse({ email, resourceId: resource.id, code: new FormData(event.currentTarget).get('code') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? t('error_invalid')); return; }
    setError(''); setPending(true);
    try {
      const result = await confirm({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, 'download') } });
      if (!result.ok) { fail(result.reason); return; }
      setUrl(result.url); setStep('done');
    } catch { fail('failed'); }
    finally { setPending(false); }
  };
  const field = 'mt-2 w-full rounded-md border border-input bg-card px-4 py-3 text-foreground';
  return <section className="mx-auto max-w-3xl px-6 pb-20 md:px-12" aria-labelledby="download-confirm-heading">
    <h2 id="download-confirm-heading" className="font-display text-4xl">{t('heading')}</h2>
    <p className="mt-3 break-words text-lg text-foreground">{resource.title}</p>
    {step === 'done' ? <div role="status" className="mt-6">
      <p className="mb-4">{t('ready')}</p>
      <Button asChild><a href={url}>{t('save')}</a></Button>
    </div> : <form onSubmit={onSubmit} className="mt-6 grid gap-5">
      <p className="break-words text-muted-foreground">{step === 'email' ? t('member_text') : fill(t('code_text'), { email, title: resource.title })}</p>
      {step === 'email' ? <label>{t('email_label')}<input name="email" type="email" required maxLength={254} autoComplete="email" autoFocus value={email} onChange={e => setEmail(e.target.value)} className={field} /></label>
        : <label>{t('code_label')}<input key="code" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus className={`${field} text-center font-mono text-2xl tracking-[0.3em]`} /></label>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={pending} type="submit">{pending ? t(step === 'email' ? 'sending' : 'checking') : t(step === 'email' ? 'send' : 'confirm')}</Button>
        <Button variant="ghost" disabled={pending} type="button" onClick={onCancel}>{t('cancel')}</Button>
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {needsJoin && <Button asChild variant="outline"><Link to="/join">{t('join')}</Link></Button>}
      {step === 'code' && <div className="flex flex-wrap gap-2">
        <Button variant="ghost" type="button" disabled={pending || wait > 0} onClick={() => void send()}>{t('resend')}{wait > 0 ? ` (${wait}s)` : ''}</Button>
        <Button variant="ghost" type="button" disabled={pending} onClick={() => { setStep('email'); setError(''); setNeedsJoin(false); }}>{t('change')}</Button>
      </div>}
    </form>}
  </section>;
}
