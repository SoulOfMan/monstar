import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { signupSchema, downloadSchema, downloadConfirmSchema, confirmSchema } from './community-schema';
import { ratingSchema } from './download-rating';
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

// One query base and one mapper for every public view of a download, so the list and the item page never disagree.
const DOWNLOAD_FIELDS = 'id, slug, category, title, detail, description, thumbnail_path, preview_path, rating_count, rating_sum' as const;
type PublicDb = ReturnType<typeof import('./database.server').publicDatabase>;
type DownloadRow = { id: string; slug: string; category: string; title: string; detail: string; description: string; thumbnail_path: string | null; preview_path: string | null; rating_count: number; rating_sum: number };
function toPublicDownload(db: PublicDb, { thumbnail_path, preview_path, rating_count, rating_sum, ...item }: DownloadRow) {
  return {
    ...item,
    ratingCount: rating_count,
    ratingSum: rating_sum,
    previewUrl: preview_path && canHavePreview(item.category) ? db.storage.from(PREVIEW_BUCKET).getPublicUrl(preview_path).data.publicUrl : null,
    thumbnailUrl: thumbnail_path ? db.storage.from(THUMBNAIL_BUCKET).getPublicUrl(thumbnail_path).data.publicUrl : null,
  };
}
const unavailable = 'Downloads are temporarily unavailable. Please try again.';

export const listDownloads = createServerFn({ method: 'GET' }).handler(async () => {
  const { publicDatabase } = await import('./database.server');
  const db = publicDatabase();
  const { data, error } = await db.from('download_resources').select(DOWNLOAD_FIELDS).eq('published', true).order('created_at', { ascending: false });
  if (error) throw new Error(unavailable);
  return (data ?? []).map((row) => toPublicDownload(db, row));
});

/** One published download for its details page, found by the name in its address (or its id, for older links); null when missing or hidden. */
export const getDownload = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(async ({ data }) => {
    const { publicDatabase } = await import('./database.server');
    const db = publicDatabase();
    const find = (column: 'slug' | 'id') => db.from('download_resources').select(DOWNLOAD_FIELDS).eq(column, data.slug).eq('published', true).maybeSingle();
    let found = /^[a-z0-9-]+$/.test(data.slug) ? await find('slug') : null;
    if (!found?.data && !found?.error && z.uuid().safeParse(data.slug).success) found = await find('id');
    if (found?.error) throw new Error(unavailable);
    return found?.data ? toPublicDownload(db, found.data) : null;
  });

export const rateDownload = createServerFn({ method: 'POST' })
  .inputValidator(ratingSchema)
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import('./captcha.server');
    const captcha = await checkCaptcha(data.captchaToken, 'rate');
    if (!captcha.ok) return { ok: false as const, reason: 'check' as const };
    const { saveRating } = await import('./download-rating.server');
    return saveRating(data.resourceId, data.stars, data.device, captcha.score);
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
