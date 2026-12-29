import { z } from 'zod';
import { ALLOWED_SUBJECTS } from '../models/Lecture.js';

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

const safeResourceSchema = z
  .object({
    title: z.string().trim().min(1, 'Resource title required.').max(100),
    url: z
      .string()
      .trim()
      .url('Resource URL must be a valid link.')
      .refine((v) => /^https?:\/\//i.test(v), 'Only http/https links are allowed.'),
  })
  .strict();

export const createBatchSchema = z
  .object({
    name: z.string().trim().min(3, 'Batch name must be at least 3 characters.').max(100),
    description: z.string().trim().max(600).optional().default(''),
    price: z.coerce.number().min(0, 'Price cannot be negative.').max(100000).optional().default(0),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateBatchSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),
    description: z.string().trim().max(600).optional(),
    price: z.coerce.number().min(0).max(100000).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const createDoubtSchema = z
  .object({
    message: z.string().trim().min(1, 'Please type your doubt.').max(500, 'Doubt must be under 500 characters.'),
  })
  .strict();

export const setProgressSchema = z
  .object({
    completed: z.boolean(),
  })
  .strict();

export const createLectureSchema = z
  .object({
    batchId: z.string().trim().min(10, 'Please select a batch.'),
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
    description: z.string().trim().max(2000).optional().default(''),
    subject: z.enum(ALLOWED_SUBJECTS, { message: 'Please select a valid subject.' }),
    chapter: z.string().trim().max(100).optional().default(''),
    provider: z.enum(['youtube', 'livekit']).optional().default('youtube'),
    youtubeInput: z.string().trim().max(300).optional().default(''),
    duration: z.string().trim().max(16).optional().default(''),
    type: z.enum(['recorded', 'live']).optional().default('recorded'),
    liveStatus: z.enum(['live', 'ended']).optional(),
    resources: z.array(safeResourceSchema).max(5).optional().default([]),
    isPublished: z.boolean().optional().default(true),
  })
  .strict();

export const updateLectureSchema = z
  .object({
    batchId: z.string().trim().min(10).optional(),
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140).optional(),
    description: z.string().trim().max(2000).optional(),
    subject: z.enum(ALLOWED_SUBJECTS, { message: 'Please select a valid subject.' }).optional(),
    chapter: z.string().trim().max(100).optional(),
    provider: z.enum(['youtube', 'livekit']).optional(),
    youtubeInput: z.string().trim().max(300).optional(),
    duration: z.string().trim().max(16).optional(),
    type: z.enum(['recorded', 'live']).optional(),
    liveStatus: z.enum(['live', 'ended']).optional(),
    resources: z.array(safeResourceSchema).max(5).optional(),
    isPublished: z.boolean().optional(),
  })
  .strict();

export const addBatchTeacherSchema = z
  .object({
    teacherId: z.string().trim().min(10, 'Invalid teacher ID.'),
  })
  .strict();

export const createTeacherSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
    email: emailField,
    password: passwordField,
    subjectSpecialty: z.string().trim().max(80).optional().default(''),
  })
  .strict();

export const updateTeacherSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    subjectSpecialty: z.string().trim().max(80).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const resetTeacherPasswordSchema = z
  .object({
    password: passwordField,
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
    subjectSpecialty: z.string().trim().max(80).optional(),
  })
  .strict();

export const updateNotificationsSchema = z
  .object({
    newLectures: z.boolean(),
    announcements: z.boolean(),
    emailUpdates: z.boolean(),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ required_error: 'Current password is required.' }).min(1, 'Current password is required.').max(72),
    newPassword: passwordField,
    confirmPassword: z.string({ required_error: 'Please confirm your new password.' }),
  })
  .strict()
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });
