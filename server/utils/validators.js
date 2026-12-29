import { z } from 'zod';

const passwordField = z
  .string({ required_error: 'Password is required.' })
  .min(6, 'Password must be at least 6 characters long.')
  .max(72, 'Password cannot exceed 72 characters.');

const emailField = z
  .string({ required_error: 'Email address is required.' })
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address.')
  .max(160, 'Email address is too long.');

// Public registration is strictly for STUDENTS — no `role` accepted!
export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Full name is required.' })
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(80, 'Name cannot exceed 80 characters.'),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string({ required_error: 'Please confirm your password.' }),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const loginSchema = z
  .object({
    email: emailField,
    password: z
      .string({ required_error: 'Password is required.' })
      .min(1, 'Password is required.')
      .max(72, 'Password is too long.'),
    rememberMe: z.boolean().optional().default(true),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailField,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z
      .string({ required_error: 'Reset token is missing.' })
      .trim()
      .regex(/^[a-f0-9]{64}$/i, 'Invalid or expired password reset link.'),
    password: passwordField,
    confirmPassword: z.string({ required_error: 'Please confirm your password.' }),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export function validateBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const fieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] || '_form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: result.error.issues[0]?.message || 'Invalid input.',
      fieldErrors,
    };
  }
  return { ok: true, data: result.data };
}
