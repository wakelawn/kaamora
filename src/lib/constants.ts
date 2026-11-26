// KAAMORA platform constants — statuses, roles and the booking state machine.
// SQLite (Prisma) cannot store native enums, so every enum-like value lives
// here and is enforced again by zod schemas + server-side transition checks.

export const ROLES = {
  CUSTOMER: "CUSTOMER",
  PROFESSIONAL: "PROFESSIONAL",
  ADMIN: "ADMIN",
} as const;
export type Role = keyof typeof ROLES;

export const BOOKING_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
  "QUOTATION_SUBMITTED",
  "QUOTATION_APPROVED",
  "SCHEDULED",
  "PROFESSIONAL_EN_ROUTE",
  "IN_PROGRESS",
  "COMPLETED",
  "PAYMENT_CONFIRMED",
  "REVIEWED",
  "CANCELLED",
  "REJECTED",
  "DISPUTED",
  "RESCHEDULED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_KINDS = ["STANDARD", "FIXNOW", "COMMUNITY"] as const;
export type BookingKind = (typeof BOOKING_KINDS)[number];

// Allowed forward transitions. The action a user takes is always expressed as
// a transition; role permission is checked separately in TRANSITION_ROLES.
export const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["QUOTATION_SUBMITTED", "CANCELLED"],
  QUOTATION_SUBMITTED: ["QUOTATION_APPROVED", "CANCELLED"],
  QUOTATION_APPROVED: ["SCHEDULED", "CANCELLED"],
  SCHEDULED: ["PROFESSIONAL_EN_ROUTE", "RESCHEDULED", "CANCELLED"],
  RESCHEDULED: ["SCHEDULED", "CANCELLED"],
  PROFESSIONAL_EN_ROUTE: ["IN_PROGRESS"],
  IN_PROGRESS: ["COMPLETED", "DISPUTED"],
  COMPLETED: ["PAYMENT_CONFIRMED", "DISPUTED"],
  PAYMENT_CONFIRMED: ["REVIEWED"],
  REVIEWED: [],
  CANCELLED: [],
  REJECTED: [],
  DISPUTED: ["IN_PROGRESS", "CANCELLED"], // admin arbitration only
};

// Which role may perform each transition. "*" = customer OR professional
// participant. ADMIN is always allowed to arbitrate (DISPUTED exits).
export const TRANSITION_ROLES: Partial<Record<BookingStatus, Partial<Record<BookingStatus, (Role | "*")[]>>> > = {
  REQUESTED: {
    ACCEPTED: ["PROFESSIONAL"],
    REJECTED: ["PROFESSIONAL"],
    CANCELLED: ["CUSTOMER"],
  },
  ACCEPTED: {
    QUOTATION_SUBMITTED: ["PROFESSIONAL"],
    CANCELLED: ["CUSTOMER"],
  },
  QUOTATION_SUBMITTED: {
    QUOTATION_APPROVED: ["CUSTOMER"],
    CANCELLED: ["CUSTOMER"],
  },
  QUOTATION_APPROVED: {
    SCHEDULED: ["CUSTOMER", "PROFESSIONAL"],
    CANCELLED: ["CUSTOMER"],
  },
  SCHEDULED: {
    PROFESSIONAL_EN_ROUTE: ["PROFESSIONAL"],
    RESCHEDULED: ["CUSTOMER", "PROFESSIONAL"],
    CANCELLED: ["CUSTOMER"],
  },
  RESCHEDULED: {
    SCHEDULED: ["CUSTOMER", "PROFESSIONAL"],
    CANCELLED: ["CUSTOMER", "PROFESSIONAL"],
  },
  PROFESSIONAL_EN_ROUTE: {
    IN_PROGRESS: ["PROFESSIONAL"],
  },
  IN_PROGRESS: {
    COMPLETED: ["PROFESSIONAL"],
    DISPUTED: ["CUSTOMER"],
  },
  COMPLETED: {
    PAYMENT_CONFIRMED: ["CUSTOMER"],
    DISPUTED: ["CUSTOMER"],
  },
  PAYMENT_CONFIRMED: {
    REVIEWED: ["CUSTOMER"],
  },
  DISPUTED: {
    IN_PROGRESS: ["ADMIN"],
    CANCELLED: ["ADMIN"],
  },
};

export function canTransition(from: BookingStatus, to: BookingStatus, role: Role): boolean {
  const allowed = TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) return false;
  const roleMap = TRANSITION_ROLES[from]?.[to];
  if (!roleMap) return false;
  return roleMap.includes(role) || roleMap.includes("*");
}

export function isTerminalStatus(status: BookingStatus): boolean {
  return (TRANSITIONS[status] ?? []).length === 0;
}

// ─── Community Fix ───────────────────────────────────────────────────────────

export const COMMUNITY_STATUSES = [
  "OPEN",
  "GROUPED",
  "PROFESSIONAL_ASSIGNED",
  "QUOTATION_SUBMITTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type CommunityStatus = (typeof COMMUNITY_STATUSES)[number];

// ─── FixNow ──────────────────────────────────────────────────────────────────

export const URGENT_STATUSES = [
  "OPEN",
  "ACCEPTED",
  "EN_ROUTE",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type UrgentStatus = (typeof URGENT_STATUSES)[number];

export const URGENT_ELIGIBLE_CATEGORY_SLUGS = [
  "plumbing",
  "electrical",
  "water-pump-repair",
  "appliance-repair",
  "general-maintenance",
];

// ─── Verification ────────────────────────────────────────────────────────────

export const VERIFICATION_STATUSES = ["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const PAYMENT_STATUSES = ["CREATED", "PAID", "FAILED", "REFUNDED"] as const;

export const NOTIFICATION_TYPES = [
  "BOOKING",
  "COMMUNITY",
  "URGENT",
  "PAYMENT",
  "SYSTEM",
  "VERIFICATION",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const SESSION_COOKIE = "kaamora_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function shortCode(): string {
  // 8 random base-36 chars — collision-safe even within the same millisecond.
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("").toUpperCase();
}

export function bookingCode(): string {
  return `KMB-${shortCode()}`;
}

export function communityCode(): string {
  return `CFX-${shortCode()}`;
}

export function urgentCode(): string {
  return `FIX-${shortCode()}`;
}
