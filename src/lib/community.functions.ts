import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { signupSchema, downloadSchema, downloadConfirmSchema, confirmSchema } from './community-schema';
import { PREVIEW_BUCKET, THUMBNAIL_BUCKET, canHavePreview } from './admin-schema';

// Joining takes two steps: a code is emailed first, and only the right code adds the member.
export const requestJoinCode = createServerFn({ method: 'POST' })
  .inputValidator(signupSchema)
  .handler(async ({ data }) => {
    // While the site is locked, joining works only if the owner kept it open.
    const { readLaunch } = await import('./launch.server');
    if (!(await readLaunch()).joinOpen) return { ok: false, reason: 'unavailable' as const };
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
  const db = publicDatabase();
  const { data, error } = await db.from('download_resources')
    .select('id, category, title, detail, thumbnail_path, preview_path').eq('published', true).order('created_at', { ascending: false });
  if (error) throw new Error('Downloads are temporarily unavailable. Please try again.');
  return (data ?? []).map(({ thumbnail_path, preview_path, ...item }) => ({
    ...item,
    previewUrl: preview_path && canHavePreview(item.category) ? db.storage.from(PREVIEW_BUCKET).getPublicUrl(preview_path).data.publicUrl : null,
    thumbnailUrl: thumbnail_path ? db.storage.from(THUMBNAIL_BUCKET).getPublicUrl(thumbnail_path).data.publicUrl : null,
  }));
});

/** One published download for its details page; null when it does not exist or is hidden. */
export const getDownload = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data }) => {
    if (!z.uuid().safeParse(data.id).success) return null;
    const { publicDatabase } = await import('./database.server');
    const db = publicDatabase();
    const { data: row, error } = await db.from('download_resources')
      .select('id, category, title, detail, description, thumbnail_path, preview_path').eq('id', data.id).eq('published', true).maybeSingle();
    if (error) throw new Error('Downloads are temporarily unavailable. Please try again.');
    if (!row) return null;
    const { thumbnail_path, preview_path, ...item } = row;
    return { ...item,
      previewUrl: preview_path && canHavePreview(item.category) ? db.storage.from(PREVIEW_BUCKET).getPublicUrl(preview_path).data.publicUrl : null,
      thumbnailUrl: thumbnail_path ? db.storage.from(THUMBNAIL_BUCKET).getPublicUrl(thumbnail_path).data.publicUrl : null };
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
