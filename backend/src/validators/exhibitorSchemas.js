import { z } from 'zod';

export const createBoothSchema = z.object({
  boothNumber: z.string().min(1).max(20),
  size: z.string().min(1).max(20),
  price: z.number().positive(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
});

export const updateBoothSchema = z.object({
  boothNumber: z.string().min(1).max(20).optional(),
  size: z.string().min(1).max(20).optional(),
  price: z.number().positive().optional(),
  isAvailable: z.boolean().optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
});

export const createEventApplicationSchema = z.object({
  companyName: z.string().min(2).max(200),
  description: z.string().min(50).max(1000),
  products: z.array(z.string()).optional(),
  expectedAttendees: z.number().int().min(0).optional(),
  specialRequirements: z.string().optional(),
  // kept optional for backward compatibility with older clients
  showcaseDescription: z.string().min(10).max(1000).optional(),
  boothId: z.string().min(1)
});

export const updateEventApplicationSchema = z.object({
  productInfo: z.string().min(10).max(2000),
  staffDetails: z.string().min(10).max(1000),
  products: z.array(z.string()).optional(),
  expectedAttendees: z.number().int().min(0).optional(),
  specialRequirements: z.string().optional(),
});

export const assignBoothSchema = z.object({
  boothId: z.string().min(1),
});

export const reviewApplicationSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminNotes: z.string().optional(),
});

export const updateOrganizationProfileSchema = z.object({
  organizationName: z.string().min(2).max(200),
  organizationLogoUrl: z.string().url(),
  organizationDescription: z.string().min(10).max(1000),
  companyDetails: z.string().min(10).max(1000),
});
