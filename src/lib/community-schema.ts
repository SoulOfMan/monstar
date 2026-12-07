import { z } from 'zod';
export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.string().trim().email('Enter a valid email.').max(254).transform(value => value.toLowerCase()),
  audience: z.enum(['Artist', 'Producer', 'Fan']).optional(),
  phone: z.string().trim().max(40).default(''),
  country: z.string().trim().max(100).default(''),
  social: z.string().trim().max(300).default(''),
  onMap: z.boolean().default(true),
  website: z.string().max(0, 'Unable to submit.').default(''),
});
export const downloadSchema = signupSchema.extend({ resourceId: z.string().uuid() });
