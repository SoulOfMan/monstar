// @vitest-environment node
// Opt-in real-service test. Fixtures are created/removed through the database data tool.
// Never prints code values or signed links. Uses only the email provider's test inbox.
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { requestDownloadCode, confirmDownloadCode } from '@/lib/download.server';
import { supabaseAdmin as db } from '@/integrations/supabase/client.server';
import { hashCode } from '@/lib/join-code';

const email = 'delivered@resend.dev';
const first = 'dc9d8e93-81d4-414e-a4b1-ae6261072e01';
const other = 'dc9d8e93-81d4-414e-a4b1-ae6261072e02';
const realFetch = globalThis.fetch;
const letters: { text: string; status: number }[] = [];
let code = '';
let membersBefore = 0;
let pinsBefore = 0;
const browserScript = "import asyncio, os\nfrom pathlib import Path\nfrom playwright.async_api import async_playwright, expect\nROOT=Path('/tmp/browser/download-otp')\nROOT.mkdir(parents=True,exist_ok=True)\nasync def main():\n async with async_playwright() as p:\n  b=await p.chromium.launch(headless=True)\n  page=await b.new_page(viewport={'width':390,'height':844})\n  errors=[]\n  page.on('pageerror',lambda e:errors.append(str(e)))\n  await page.goto('http://localhost:8080/downloads',wait_until='networkidle')\n  await page.get_by_text('Other OTP QA sample',exact=True).locator('..').locator('..').get_by_role('button',name='Download',exact=True).click()\n  await page.get_by_label('Community email').fill('delivered@resend.dev')\n  await page.get_by_role('button',name='Send download code',exact=True).click()\n  await expect(page.get_by_label('6-digit code',exact=True)).to_be_visible(timeout=20000)\n  await page.get_by_label('6-digit code',exact=True).fill(os.environ['TEST_DOWNLOAD_CODE'])\n  await page.get_by_role('button',name='Confirm download',exact=True).click()\n  await expect(page.get_by_role('link',name='Save file',exact=True)).to_be_visible(timeout=20000)\n  await page.get_by_role('heading',name='Confirm your download').locator('..').screenshot(path=str(ROOT/'ready-phone.png'))\n  async with page.expect_download() as d:\n   await page.get_by_role('link',name='Save file',exact=True).click()\n  download=await d.value\n  await download.save_as(str(ROOT/'downloaded.txt'))\n  assert (ROOT/'downloaded.txt').read_text()=='MonStar download OTP test file\\n'\n  assert not errors\n  print('Real page: email request, OTP confirmation, private file download and mobile layout passed.')\n  await b.close()\nasyncio.run(main())\n";
const run = process.env['RUN_DOWNLOAD_INTEGRATION'] === '1';

describe.skipIf(!run)('real member download OTP and private file', () => {
  beforeAll(async () => {
    globalThis.fetch = async (input, init) => {
      const response = await realFetch(input, init);
      if (String(input).endsWith('/emails') && typeof init?.body === 'string') {
        const body = JSON.parse(init.body) as { text: string };
        letters.push({ text: body.text, status: response.status });
      }
      return response;
    };
    membersBefore = (await db.from('community_signups').select('id', { count: 'exact', head: true })).count ?? 0;
    pinsBefore = (await db.from('fan_pins').select('id', { count: 'exact', head: true })).count ?? 0;
    const upload = await db.storage.from('monstar-downloads').upload(`${first}/qa.txt`, new Blob(['MonStar download OTP test file\n'], { type: 'text/plain' }), { upsert: true });
    expect(upload.error).toBeNull();
    const secondUpload = await db.storage.from('monstar-downloads').upload(`${other}/qa.txt`, new Blob(['MonStar download OTP test file\n'], { type: 'text/plain' }), { upsert: true });
    expect(secondUpload.error).toBeNull();
  }, 30000);
  afterAll(async () => { globalThis.fetch = realFetch; }, 30000);

  it('refuses non-members without creating a code or sending email', async () => {
    const result = await requestDownloadCode('not-a-member-qa@example.com', first, 0.9);
    expect(result).toEqual({ ok: false, reason: 'member' });
    expect(letters).toHaveLength(0);
    expect((await db.from('download_codes').select('id').eq('email', 'not-a-member-qa@example.com')).data).toHaveLength(0);
  });
  it('emails one code and sends nothing again within 60 seconds', async () => {
    expect(await requestDownloadCode(email, first, 0.9)).toEqual({ ok: true });
    expect(letters).toHaveLength(1);
    const timing = await db.from('download_codes').select('created_at, expires_at').eq('email', email).eq('resource_id', first).single();
    if (!timing.data) throw new Error('Missing test code timing');
    expect(Math.round((Date.parse(timing.data.expires_at) - Date.parse(timing.data.created_at)) / 1000)).toBe(600);
    expect(letters[0]?.status).toBe(200);
    const found = letters[0]?.text.match(/\b\d{6}\b/);
    if (!found?.[0]) throw new Error('The test code email contained no code');
    code = found[0];
    expect(await requestDownloadCode(email, first, 0.9)).toEqual({ ok: true });
    expect(letters).toHaveLength(1);
    expect(await db.rpc('reserve_download_code', { _id: crypto.randomUUID(), _email: email, _resource_id: first, _hash: await hashCode('test', '654321') })).toMatchObject({ data: false, error: null });
  });
  it('cannot use a code for another resource and exposes no file link on a wrong code', async () => {
    const wrongResource = await confirmDownloadCode(email, other, code, 0.9);
    expect(wrongResource).toEqual({ ok: false, reason: 'invalid' });
    const wrongCode = code === '999999' ? '888888' : '999999';
    expect(await confirmDownloadCode(email, first, wrongCode, 0.9)).toEqual({ ok: false, reason: 'invalid' });
  });
  it('confirms once, reads the private file and emails a 24-hour link without adding a member or pin', async () => {
    const concurrent = await Promise.all([confirmDownloadCode(email, first, code, 0.9), confirmDownloadCode(email, first, code, 0.9)]);
    expect(concurrent.filter(item => item.ok)).toHaveLength(1);
    const result = concurrent.find(item => item.ok);
    if (!result?.ok) throw new Error('Test confirmation failed');
    const response = await realFetch(result.url);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('MonStar download OTP test file\n');
    const token = new URL(result.url).searchParams.get('token');
    if (!token) throw new Error('Missing download token');
    const part = token.split('.')[1];
    if (!part) throw new Error('Missing expiry');
    const payload = JSON.parse(Buffer.from(part, 'base64url').toString()) as { exp: number; iat: number };
    expect(payload.exp - payload.iat).toBe(300);
    expect(letters).toHaveLength(2);
    expect(letters[1]?.status).toBe(200);
    const emailedUrl = letters[1]?.text.match(/https:\/\/\S+/)?.[0];
    if (!emailedUrl) throw new Error('Missing emailed link');
    const emailToken = new URL(emailedUrl).searchParams.get('token')?.split('.')[1];
    if (!emailToken) throw new Error('Missing emailed expiry');
    const emailPayload = JSON.parse(Buffer.from(emailToken, 'base64url').toString()) as { exp: number; iat: number };
    expect(emailPayload.exp - emailPayload.iat).toBe(86400);
    expect((await db.from('community_signups').select('id', { count: 'exact', head: true })).count).toBe(membersBefore);
    expect((await db.from('fan_pins').select('id', { count: 'exact', head: true })).count).toBe(pinsBefore);
    expect((await db.from('download_events').select('id, captcha_score').eq('resource_id', first).eq('email', email)).data).toHaveLength(1);
    expect(await confirmDownloadCode(email, first, code, 0.9)).toEqual({ ok: false, reason: 'invalid' });
    expect((await db.from('download_codes').select('id').eq('email', email).eq('resource_id', first)).data).toHaveLength(0);
  });
  it('rejects an expired code at 10 minutes and a correct code after 5 wrong attempts', async () => {
    // These time/attempt fixtures are prepared by the data tool before this test run.
    const expired = 'dc9d8e93-81d4-414e-a4b1-ae6261072e03';
    const locked = 'dc9d8e93-81d4-414e-a4b1-ae6261072e04';
    expect((await db.rpc('consume_download_code', { _id: expired, _email: 'expired-qa@example.com', _resource_id: other, _hash: await hashCode(expired, '123456') })).data).toBe('expired');
    expect((await db.rpc('consume_download_code', { _id: locked, _email: 'locked-qa@example.com', _resource_id: first, _hash: await hashCode(locked, '123456') })).data).toBe('expired');
  });
  it.skipIf(process.env['RUN_DOWNLOAD_BROWSER'] !== '1')('completes the real browser flow with its received code and downloads the file', async () => {
    expect(await requestDownloadCode(email, other, 0.9)).toEqual({ ok: true });
    const browserCode = letters.at(-1)?.text.match(/\b\d{6}\b/)?.[0];
    if (!browserCode) throw new Error('No code for the browser test');
    const browser = spawnSync('python3', ['-c', browserScript], { env: { ...process.env, TEST_DOWNLOAD_CODE: browserCode }, encoding: 'utf8', timeout: 90000 });
    if (browser.status !== 0) throw new Error(`Browser download check failed: ${browser.stderr}`);
    expect(browser.stdout).toContain('private file download');
  }, 120000);

});
