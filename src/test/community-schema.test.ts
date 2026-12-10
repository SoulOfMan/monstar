import { describe, expect, it } from 'vitest';
import { signupSchema, downloadSchema } from '@/lib/community-schema';
describe('Community data rules', () => {
  it('accepts the full requested profile', () => {
    const profile = signupSchema.parse({name:'Test Artist',email:'artist@example.com',audience:'Artist',phone:'+2341234567',country:'Nigeria',social:'@artist'});
    expect(profile).toMatchObject({name:'Test Artist',email:'artist@example.com',audience:'Artist',phone:'+2341234567',country:'Nigeria',social:'@artist'});
  });
  it('accepts only an email without requiring a name for member downloads', () => {
    expect(downloadSchema.safeParse({resourceId:'f3b0bf62-ea9c-4b6e-a113-9757585e63d8',email:'artist@example.com'}).success).toBe(true);
  });
  it('requires a valid email for free downloads', () => {
    expect(downloadSchema.safeParse({resourceId:'f3b0bf62-ea9c-4b6e-a113-9757585e63d8',name:'Artist',email:'invalid'}).success).toBe(false);
  });
  it.each(['Artist','Producer','Fan'])('accepts the %s category', audience => {
    expect(signupSchema.parse({name:'Test',email:'test@example.com',audience}).audience).toBe(audience);
  });
  it('accepts a country from the list, or none', () => {
    expect(signupSchema.parse({name:'Test',email:'test@example.com',country:'Nigeria'}).country).toBe('Nigeria');
    expect(signupSchema.parse({name:'Test',email:'test@example.com'}).country).toBe('');
  });
  it('rejects a country that is not in the list', () => {
    expect(signupSchema.safeParse({name:'Test',email:'test@example.com',country:'Naija'}).success).toBe(false);
  });
  it('rejects privilege labels in the audience category', () => {
    expect(signupSchema.safeParse({name:'Test',email:'test@example.com',audience:'admin'}).success).toBe(false);
  });
});
