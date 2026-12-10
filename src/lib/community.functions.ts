import { createServerFn } from '@tanstack/react-start';
import { signupSchema, downloadSchema, downloadConfirmSchema, confirmSchema } from './community-schema';

// Joining takes two steps: a code is emailed first, and only the right code adds the member.
export const requestJoinCode = createServerFn({ method: 'POST' })
  .inputValidator(signupSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'join');
    if (!captcha.ok) return { ok: false, reason: 'check' as const };
    const { requestCode } = await import('./join.server');
    const outcome = await requestCode({
      name: data.name, email: data.email, audience: data.audience ?? null,
      phone: data.phone, country: data.country, social: data.social,
    }, data.onMap, captcha.score);
    return { ok: outcome === 'ok', reason: outcome };
  });

export const confirmJoin = createServerFn({ method: 'POST' })
  .inputValidator(confirmSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'join');
    if (!captcha.ok) return { ok: false as const, reason: 'check' as const };
    const { confirmCode } = await import('./join.server');
    return confirmCode(data.email, data.code);
  });

export const listDownloads = createServerFn({ method: 'GET' }).handler(async () => {
  const { publicDatabase } = await import('./database.server');
  const { data, error } = await publicDatabase().from('download_resources')
    .select('id, category, title, detail').eq('published', true).order('created_at', { ascending: false });
  if (error) throw new Error('Downloads are temporarily unavailable. Please try again.');
  return data ?? [];
});

export const requestDownloadOtp = createServerFn({ method: 'POST' })
  .inputValidator(downloadSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'download');
    if (!captcha.ok) return { ok: false as const, reason: 'check' as const };
    const { requestDownloadCode } = await import('./download.server');
    return requestDownloadCode(data.email, data.resourceId, captcha.score);
  });

export const confirmDownloadOtp = createServerFn({ method: 'POST' })
  .inputValidator(downloadConfirmSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'download');
    if (!captcha.ok) return { ok: false as const, reason: 'check' as const };
    const { confirmDownloadCode } = await import('./download.server');
    return confirmDownloadCode(data.email, data.resourceId, data.code, captcha.score);
  });
