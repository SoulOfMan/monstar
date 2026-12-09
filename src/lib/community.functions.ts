import { createServerFn } from '@tanstack/react-start';
import { signupSchema, downloadSchema, confirmSchema } from './community-schema';
import { fileNameFromPath } from './admin-schema';

const EMAIL_LINK_SECONDS = 60 * 60 * 24;

// Visitors cannot set their own score, so the server adds it after the sign-up is saved.
async function recordSignupScore(email: string, score: number | null) {
  if (score === null) return;
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    await supabaseAdmin.from('community_signups').update({ captcha_score: score }).eq('email', email).is('captcha_score', null);
  } catch { /* the sign-up itself is already saved */ }
}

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

export const unlockDownload = createServerFn({ method: 'POST' })
  .inputValidator(downloadSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'download');
    if (!captcha.ok) return { ok: false as const, url: null, reason: 'check' as const };
    const { publicDatabase } = await import('./database.server');
    const db = publicDatabase();
    const { data: resource, error: lookupError } = await db.from('download_resources')
      .select('id, title').eq('id', data.resourceId).eq('published', true).maybeSingle();
    if (lookupError || !resource) return { ok: false as const, url: null };
    // Privileged access is restricted to this published resource after validated lead submission.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: file } = await supabaseAdmin.from('download_files').select('storage_path')
      .eq('resource_id', resource.id).maybeSingle();
    if (!file) return { ok: false as const, url: null };
    const { error: signupError } = await db.from('community_signups').insert({ name: data.name, email: data.email });
    if (signupError && signupError.code !== '23505') return { ok: false as const, url: null };
    if (!signupError) await recordSignupScore(data.email, captcha.score);
    const { error: eventError } = await supabaseAdmin.from('download_events').insert({ resource_id: resource.id, name: data.name, email: data.email, captcha_score: captcha.score });
    if (eventError) return { ok: false as const, url: null };
    const { data: signed, error } = await supabaseAdmin.storage.from('monstar-downloads').createSignedUrl(file.storage_path, 300, { download: fileNameFromPath(file.storage_path) });
    if (error || !signed) return { ok: false as const, url: null };
    // The emailed link lasts a day, so the file can still be fetched after the page is closed.
    const { data: later } = await supabaseAdmin.storage.from('monstar-downloads').createSignedUrl(file.storage_path, EMAIL_LINK_SECONDS, { download: fileNameFromPath(file.storage_path) });
    if (later) {
      const { sendDownloadEmail } = await import('./email.server');
      await sendDownloadEmail({ name: data.name, email: data.email, title: resource.title, url: later.signedUrl });
    }
    return { ok: true as const, url: signed.signedUrl };
  });
