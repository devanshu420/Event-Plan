import { z } from 'zod';
import { isValidPhone, normalizePhone } from '../utils/sanitize.js';

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password is too long')
  .refine((v) => /[A-Z]/.test(v), 'Password must include at least one uppercase letter')
  .refine((v) => /[a-z]/.test(v), 'Password must include at least one lowercase letter')
  .refine((v) => /\d/.test(v), 'Password must include at least one number');

const phoneField = z
  .string()
  .trim()
  .refine((v) => isValidPhone(v), 'Please enter a valid mobile number with country code (e.g., +919876543210)')
  .transform((v) => normalizePhone(v));

export const customerRegisterSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    phone: phoneField,
    password: strongPassword,
    confirmPassword: z.string(),
    city: z.string().trim().max(80).optional().default('Indore'),
    acceptTerms: z.literal(true, {
      error: 'Please accept the Terms and Conditions to register',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const vendorRegisterSchema = z
  .object({
    ownerName: z.string().trim().min(2, 'Owner or contact name is required').max(120),
    businessName: z.string().trim().min(2, 'Business name is required').max(140),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    phone: phoneField,
    password: strongPassword,
    confirmPassword: z.string(),
    vendorType: z.string().trim().min(2, 'Please select a vendor category'),
    primaryCategoryId: z.string().trim().optional().nullable(),
    subcategoryIds: z.array(z.string().trim()).optional().default([]),
    additionalCategories: z.array(z.string().trim()).optional().default([]),
    businessAddress: z.string().trim().max(400).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(80).default('Orai'),
    district: z.string().trim().max(80).optional().default('Jalaun'),
    state: z.string().trim().max(80).optional().default('Uttar Pradesh'),
    pincode: z.string().trim().max(12).optional().default(''),
    serviceAreas: z.union([z.array(z.string().trim()), z.string()]).optional().default(['Orai']),
    serviceDistricts: z.union([z.array(z.string().trim()), z.string()]).optional().default(['Jalaun']),
    travelRadiusKm: z.coerce.number().min(0).max(2000).optional().default(50),
    experienceYears: z.coerce.number().min(0).max(100).optional().default(0),
    description: z.string().trim().min(15, 'Please describe your business (at least 15 characters)').max(3000),
    startingPrice: z.coerce.number().min(0).optional().nullable(),
    maxPrice: z.coerce.number().min(0).optional().nullable(),
    pricingUnit: z.string().trim().max(60).optional().default(''),
    teamSize: z.coerce.number().min(1).max(5000).optional().default(1),
    portfolioUrls: z.array(z.string().trim()).optional().default([]),
    documentUrls: z.array(z.object({ label: z.string().trim(), url: z.string().trim() })).optional().default([]),
    categorySpecificDetails: z.record(z.string(), z.any()).optional().default({}),
    weddingFunctionIds: z.array(z.string().trim()).optional().default([]),
    initialListing: z.record(z.string(), z.any()).optional().nullable(),
    acceptTerms: z.literal(true, {
      error: 'Please accept the Terms and Conditions to apply as a vendor',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const emailLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

export const requestLoginOtpSchema = z.object({
  phone: phoneField,
});

export const verifyLoginOtpSchema = z.object({
  phone: phoneField,
  otp: z.string().trim().regex(/^\d{6}$/, 'Please enter the 6-digit OTP'),
  rememberMe: z.boolean().optional().default(true),
});

export const forgotPasswordEmailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

export const forgotPasswordMobileSchema = z.object({
  phone: phoneField,
});

export const verifyForgotPasswordOtpSchema = z.object({
  channel: z.enum(['EMAIL', 'WHATSAPP']),
  identifier: z.string().trim().min(3),
  otp: z.string().trim().regex(/^\d{6}$/, 'Please enter the 6-digit OTP'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Reset token is invalid or missing'),
    password: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: strongPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export function validateZod(schema, data) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      message: firstIssue?.message || 'Please check your submitted fields.',
      errors: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }
  return { ok: true, data: parsed.data };
}
