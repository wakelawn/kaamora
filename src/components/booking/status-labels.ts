// Shared human labels for booking statuses (client-safe).
export type BookingStatus =
  | "REQUESTED"
  | "ACCEPTED"
  | "QUOTATION_SUBMITTED"
  | "QUOTATION_APPROVED"
  | "SCHEDULED"
  | "RESCHEDULED"
  | "PROFESSIONAL_EN_ROUTE"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "PAYMENT_CONFIRMED"
  | "REVIEWED"
  | "CANCELLED"
  | "REJECTED"
  | "DISPUTED";

export const LABEL_MAP: Record<BookingStatus, string> = {
  REQUESTED: "Requested",
  ACCEPTED: "Accepted",
  QUOTATION_SUBMITTED: "Quotation submitted",
  QUOTATION_APPROVED: "Quotation approved",
  SCHEDULED: "Scheduled",
  RESCHEDULED: "Rescheduled",
  PROFESSIONAL_EN_ROUTE: "En route",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  PAYMENT_CONFIRMED: "Paid",
  REVIEWED: "Reviewed",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
  DISPUTED: "Disputed",
};
