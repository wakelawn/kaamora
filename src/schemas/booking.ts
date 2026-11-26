import { z } from "zod";

export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  addressId: z.string().min(1).optional().nullable(),
  addressText: z.string().min(6, "Give a full address so the professional finds you").max(300),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  cityId: z.string().min(1),
  localityId: z.string().min(1).optional().nullable(),
  problemDescription: z.string().min(10, "Describe the problem in a bit more detail").max(1500),
  photosJson: z.array(z.string().url()).max(6).optional(),
  aiConversationId: z.string().optional().nullable(),
  preferredSlot: z.string().datetime().optional().nullable(),
});

export const transitionSchema = z.discriminatedUnion("to", [
  z.object({ to: z.literal("ACCEPTED") }),
  z.object({ to: z.literal("REJECTED") }),
  z.object({ to: z.literal("CANCELLED"), note: z.string().max(300).optional() }),
  z.object({ to: z.literal("SCHEDULED"), scheduledAt: z.string() }),
  z.object({ to: z.literal("RESCHEDULED"), scheduledAt: z.string(), note: z.string().max(300).optional() }),
  z.object({ to: z.literal("PROFESSIONAL_EN_ROUTE") }),
  z.object({ to: z.literal("IN_PROGRESS") }),
  z.object({ to: z.literal("COMPLETED"), photosJson: z.array(z.string().url()).max(6).optional() }),
  z.object({ to: z.literal("PAYMENT_CONFIRMED") }),
  z.object({ to: z.literal("REVIEWED") }),
  z.object({ to: z.literal("DISPUTED"), note: z.string().max(600).optional() }),
]);

export const quotationItemSchema = z.object({
  kind: z.enum(["LABOUR", "MATERIAL"]),
  description: z.string().min(2).max(200),
  qty: z.coerce.number().min(0.5).max(1000),
  unitPrice: z.coerce.number().min(0).max(500000),
});

export const submitQuotationSchema = z.object({
  items: z.array(quotationItemSchema).min(1, "Add at least one line item").max(30),
  note: z.string().max(600).optional(),
  validDays: z.coerce.number().int().min(1).max(14).optional(),
});

export const decideQuotationSchema = z.object({
  quotationId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Rate between 1 and 5").max(5),
  comment: z.string().max(800).optional().default(""),
});

export const professionalsQuerySchema = z.object({
  categorySlug: z.string().optional(),
  q: z.string().max(120).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().min(1).max(100).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  onlineOnly: z.enum(["true", "false"]).optional(),
  verifiedOnly: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  professionalType: z.string().max(120).optional(),
});
