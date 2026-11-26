// Client-safe inferred types from the zod schemas (no server imports).
import type { z } from "zod";
import type {
  registerSchema,
  loginSchema,
  resetRequestSchema,
  resetConfirmSchema,
  onboardingSchema,
} from "./auth";

export type RegisterValues = z.infer<typeof registerSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type ResetRequestValues = z.infer<typeof resetRequestSchema>;
export type ResetConfirmValues = z.infer<typeof resetConfirmSchema>;
export type OnboardingValues = z.infer<typeof onboardingSchema>;
