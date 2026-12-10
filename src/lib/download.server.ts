import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { fileNameFromPath } from './admin-schema';
import { hashCode, makeCode, missingJoinKeys } from './join-code';
import { sendDownloadCodeEmail, sendDownloadEmail } from './email.server';

export const DOWNLOAD_LINK_SECONDS = 300;
export const EMAIL_DOWNLOAD_LINK_SECONDS = 86_400;

async function resourceFile(resourceId: string) {
  const [resource, file] = await Promise.all([
    supabaseAdmin.from('download_resources').select('id, title').eq('id', resourceId).eq('published', true).maybeSingle(),
    supabaseAdmin.from('download_files').select('storage_path').eq('resource_id', resourceId).maybeSingle(),
  ]);
  if (resource.error || file.error || !resource.data || !file.data) return null;
  return { ...resource.data, path: file.data.storage_path };
}

export async function requestDownloadCode(email: string, resourceId: string, score: number | null) {
  if (missingJoinKeys(process.env).length) return { ok: false as const, reason: 'unavailable' as const };
  const resource = await resourceFile(resourceId);
  if (!resource) return { ok: false as const, reason: 'unavailable' as const };
  const member = await supabaseAdmin.from('community_signups').select('name').eq('email', email).maybeSingle();
  if (member.error) return { ok: false as const, reason: 'failed' as const };
  if (!member.data) return { ok: false as const, reason: 'member' as const };
  const id = crypto.randomUUID();
  const code = makeCode(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0);
  const reservation = await supabaseAdmin.rpc('reserve_download_code', {
    _id: id, _email: email, _resource_id: resourceId, _hash: await hashCode(id, code), ...(score === null ? {} : { _score: score }),
  });
  if (reservation.error) return { ok: false as const, reason: 'failed' as const };
  if (!reservation.data) return { ok: true as const };
  const sent = await sendDownloadCodeEmail({ email, name: member.data.name, title: resource.title }, code);
  if (!sent) {
    await supabaseAdmin.from('download_codes').delete().eq('id', id);
    return { ok: false as const, reason: 'failed' as const };
  }
  return { ok: true as const };
}

export async function confirmDownloadCode(email: string, resourceId: string, code: string, score: number | null) {
  if (missingJoinKeys(process.env).length) return { ok: false as const, reason: 'unavailable' as const };
  const [resource, member, pending] = await Promise.all([
    resourceFile(resourceId),
    supabaseAdmin.from('community_signups').select('name').eq('email', email).maybeSingle(),
    supabaseAdmin.from('download_codes').select('id').eq('email', email).eq('resource_id', resourceId).maybeSingle(),
  ]);
  if (!resource) return { ok: false as const, reason: 'unavailable' as const };
  if (member.error || pending.error) return { ok: false as const, reason: 'failed' as const };
  if (!member.data) return { ok: false as const, reason: 'member' as const };
  if (!pending.data) return { ok: false as const, reason: 'invalid' as const };
  const consumed = await supabaseAdmin.rpc('consume_download_code', {
    _id: pending.data.id, _email: email, _resource_id: resourceId, _hash: await hashCode(pending.data.id, code),
  });
  if (consumed.error) return { ok: false as const, reason: 'failed' as const };
  if (consumed.data !== 'ok') return { ok: false as const, reason: consumed.data === 'expired' ? 'expired' as const : 'invalid' as const };
  const { data: signed, error } = await supabaseAdmin.storage.from('monstar-downloads').createSignedUrl(resource.path, DOWNLOAD_LINK_SECONDS, { download: fileNameFromPath(resource.path) });
  if (error || !signed) return { ok: false as const, reason: 'failed' as const };
  const event = await supabaseAdmin.from('download_events').insert({ resource_id: resourceId, email, name: member.data.name, captcha_score: score });
  if (event.error) return { ok: false as const, reason: 'failed' as const };
  const { data: later } = await supabaseAdmin.storage.from('monstar-downloads').createSignedUrl(resource.path, EMAIL_DOWNLOAD_LINK_SECONDS, { download: fileNameFromPath(resource.path) });
  if (later) await sendDownloadEmail({ email, name: member.data.name, title: resource.title, url: later.signedUrl });
  return { ok: true as const, url: signed.signedUrl };
}
