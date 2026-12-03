import { z } from 'zod';
import { COLLEGE_DOMAIN } from '@/utils/constants';

export const emailField = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address, like name@example.com.');

export const loginSchema = z.object({ email: emailField });
export type LoginForm = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    role: z.enum(['student', 'company']),
    name: z.string().trim().min(2, 'Enter your full name.'),
    email: emailField,
    department: z.string().optional(),
    companyName: z.string().trim().optional(),
    registrationNumber: z.string().trim().optional(),
    website: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    const need = (path: keyof typeof v, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (v.role === 'student') {
      if (!v.email.toLowerCase().endsWith(COLLEGE_DOMAIN))
        need('email', `Use your college email (it ends with ${COLLEGE_DOMAIN}).`);
      if (!v.department) need('department', 'Choose your department.');
    } else {
      if (!v.companyName) need('companyName', 'Enter the company name.');
      if (!v.registrationNumber)
        need('registrationNumber', 'Enter the commercial registration number.');
      if (!v.website) need('website', 'Enter the company website.');
      else if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v.website))
        need('website', 'Enter a full web address, like https://example.com.');
    }
  });
export type RegisterForm = z.infer<typeof registerSchema>;
