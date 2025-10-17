import { z } from 'zod';
import { UserRoles, AttendeeTypes } from '../models/User.js';

export const registerSchema = z
  .object({
    fullName: z.string().min(2).max(100),
    userName: z.string().min(3).max(30).regex(/^[a-z0-9_\.]+$/i, 'Invalid username'),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    role: z.enum(UserRoles).default('attendee'),
    rememberMe: z.boolean().optional().default(false),
    // attendee
    attendeeType: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.enum(AttendeeTypes).optional()
    ),
    profileImageUrl: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.string().url().optional()
    ),
    // organization
    organizationName: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.string().max(200).optional()
    ),
    organizationLogoUrl: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.string().url().optional()
    ),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'attendee') {
      if (!data.attendeeType) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['attendeeType'], message: 'attendeeType is required for attendee' });
      }
    }
    if (data.role === 'organization') {
      if (!data.organizationName) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['organizationName'], message: 'organizationName is required for organization' });
      }
    }
  });

export const loginSchema = z
  .object({
    identifier: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.string().min(3).max(200).optional()
    ),
    email: z.preprocess(
      (val) => (val === '' || val === null || val === undefined) ? undefined : val,
      z.string().email().optional()
    ),
    password: z.string().min(8).max(128),
    rememberMe: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.identifier && !data.email) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['identifier'], message: 'identifier (email or username) or email is required' });
    }
  });

export const requestResetSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

