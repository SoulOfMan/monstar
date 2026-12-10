import { describe, expect, it } from 'vitest';
import { downloadSchema, downloadConfirmSchema } from '@/lib/community-schema';
import { downloadCodeEmail } from '@/lib/email';

const resourceId = 'dc9d8e93-81d4-414e-a4b1-ae6261072e01';
describe('download confirmation inputs', () => {
  it('needs only a registered email input, not another name', () => {
    expect(downloadSchema.parse({ resourceId, email: '  ADA@example.com ' })).toMatchObject({ resourceId, email: 'ada@example.com' });
  });
  it('requires exactly a six-digit code with its resource', () => {
    expect(downloadConfirmSchema.safeParse({ resourceId, email: 'ada@example.com', code: '000042' }).success).toBe(true);
    expect(downloadConfirmSchema.safeParse({ resourceId, email: 'ada@example.com', code: '12345' }).success).toBe(false);
    expect(downloadConfirmSchema.safeParse({ email: 'ada@example.com', code: '000042' }).success).toBe(false);
  });
  it('sends the separate download code to its member with the selected title', () => {
    const built = downloadCodeEmail({ email_from_address: 'hello@monstar.com.ng', email_download_code_subject: 'Your code for {title}', email_download_code_text: 'Hello {name}, {code}' }, { name: 'Ada', email: 'ada@example.com', title: 'Afro Kit' }, '000042');
    expect(built?.to).toBe('ada@example.com');
    expect(built?.subject).toBe('Your code for Afro Kit');
    expect(built?.text).toContain('000042');
  });
});
