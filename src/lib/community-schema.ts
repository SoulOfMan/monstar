import { z } from 'zod';
import { countryNames } from './countries';
export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.string().trim().email('Enter a valid email.').max(254).transform(value => value.toLowerCase()),
  audience: z.enum(['Artist', 'Producer', 'Fan']).optional(),
  phone: z.string().trim().max(40).default(''),
  // Chosen from the list (or left blank), never free text, so it is spelled one way and always matches a map country.
  country: z.string().trim().max(100).default('').refine(value => value === '' || countryNames.includes(value), 'Choose your country from the list.'),
  social: z.string().trim().max(300).default(''),
  onMap: z.boolean().default(true),
  // Filled in by the form just before sending; checked with Google on the server.
  captchaToken: z.string().max(4000).default(''),
  website: z.string().max(0, 'Unable to submit.').default(''),
});
export const downloadSchema = z.object({
  email: z.string().trim().email('Enter a valid email.').max(254).transform(value => value.toLowerCase()),
  resourceId: z.string().uuid(),
  captchaToken: z.string().max(4000).default(''),
  website: z.string().max(0, 'Unable to submit.').default(''),
});
export const downloadConfirmSchema = downloadSchema.extend({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.') });
// Second step of joining: the six-digit code from the email.
export const confirmSchema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.'),
  captchaToken: z.string().max(4000).default(''),
});
