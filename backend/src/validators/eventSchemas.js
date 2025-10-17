import { z } from 'zod';

const locationSchema = z.object({
  venue: z.string().min(2).max(200),
  address: z.string().min(5).max(500),
  city: z.string().min(2).max(100),
  country: z.string().min(2).max(100),
  coordinates: z.object({
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional()
  }).optional()
});

const organizerSchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email(),
  phone: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')).transform(val => val === '' ? undefined : val)
});

const featuresSchema = z.object({
  hasNetworking: z.boolean().default(false),
  hasExhibitors: z.boolean().default(false),
  hasSessions: z.boolean().default(false),
  hasWorkshops: z.boolean().default(false),
  hasCatering: z.boolean().default(false)
});

const boothSchema = z.object({
  boothNumber: z.string().min(1).max(20).optional(),
  size: z.string().min(1).max(50), // e.g., "10x10", "20x20", "small", "medium", "large"
  price: z.number().positive().optional(), // Optional - will be auto-assigned based on size
  description: z.string().max(500).optional(),
  amenities: z.array(z.string()).max(10).optional()
});

const sessionSchema = z.object({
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

const base = {
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  theme: z.string().min(3).max(200).optional(),
  location: locationSchema,
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  organizer: organizerSchema,
  category: z.string().min(2).max(100),
  tags: z.array(z.string().min(1).max(50)).max(20).optional(),
  capacity: z.number().int().positive().optional(),
  currentAttendees: z.number().int().min(0).optional(),
  ticketPrice: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  image: z.string().min(1).refine((val) => {
    // Accept absolute URLs, relative paths, or paths starting with /
    return val.startsWith('http') || val.startsWith('/') || val.startsWith('./') || val.startsWith('../');
  }, {
    message: "Image must be a valid URL or path"
  }),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).optional(),
  features: featuresSchema.optional(),
  isPublished: z.boolean().optional(),
  booths: z.array(boothSchema).max(50).optional(),
  sessions: z.array(sessionSchema).optional(),
};

export const createEventSchema = z
  .object(base)
  .superRefine((data, ctx) => {
    if (data.endDate <= data.startDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'endDate must be after startDate' });
    }
  });

export const updateEventSchema = z
  .object({
    title: base.title.optional(),
    description: base.description.optional(),
    theme: base.theme,
    location: locationSchema.optional(),
    startDate: base.startDate.optional(),
    endDate: base.endDate.optional(),
    organizer: organizerSchema.optional(),
    category: base.category.optional(),
    tags: base.tags,
    capacity: base.capacity,
    currentAttendees: base.currentAttendees,
    ticketPrice: base.ticketPrice,
    currency: base.currency,
    image: base.image,
    status: base.status,
    features: featuresSchema.optional(),
    isPublished: base.isPublished,
    booths: base.booths,
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.endDate <= data.startDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'endDate must be after startDate' });
    }
  });


