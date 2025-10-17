import { z } from 'zod';

export const createSessionSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  type: z.enum(['session', 'workshop']),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  location: z.string().min(2).max(200),
  speaker: z.string().optional(),
  capacity: z.number().int().positive().optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
});

export const updateSessionSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().min(10).max(2000).optional(),
  type: z.enum(['session', 'workshop']).optional(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  location: z.string().min(2).max(200).optional(),
  speaker: z.string().optional(),
  capacity: z.number().int().positive().optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
});

export const registerForWorkshopSchema = z.object({
  sessionId: z.string().min(1),
});

export const searchExhibitorsSchema = z.object({
  category: z.string().optional(),
  companyName: z.string().optional(),
  products: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export const updateEventSchema = z.object({
  theme: z.string().min(3).max(200).optional(),
});
