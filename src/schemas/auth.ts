import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Enter your full name").max(80),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(10, "Enter a 10-digit mobile number").max(15).regex(/^[+\d][\d\s-]+$/, "Enter a valid phone number"),
  password: z.string().min(8, "Use at least 8 characters"),
  role: z.enum(["CUSTOMER", "PROFESSIONAL"], {
    message: "Choose an account type",
  }),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const resetRequestSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const resetConfirmSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Use at least 8 characters"),
});

export const onboardingSchema = z.object({
  headline: z.string().min(4, "A short headline helps customers trust you").max(120),
  bio: z.string().max(600).optional().default(""),
  phone: z.string().min(10).max(15),
  cityId: z.string().min(1, "Choose your city"),
  localityId: z.string().min(1, "Choose your base locality"),
  serviceRadiusKm: z.coerce.number().min(1).max(50).default(8),
  experienceYears: z.coerce.number().min(0).max(60).default(1),
  skillCategoryIds: z.array(z.string().min(1)).min(1, "Pick at least one skill"),
  availability: z.array(
    z.object({
      weekday: z.number().int().min(0).max(6),
      startMinute: z.number().int().min(0).max(1440),
      endMinute: z.number().int().min(0).max(1440),
    })
  ).min(1, "Set your working hours"),
});
