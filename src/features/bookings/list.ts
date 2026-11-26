import "server-only";
import { db } from "@/lib/db";
import type { BookingStatus } from "@/lib/constants";

/** Statuses that represent an in-flight booking (used for duplicate guards). */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "REQUESTED",
  "ACCEPTED",
  "QUOTATION_SUBMITTED",
  "QUOTATION_APPROVED",
  "SCHEDULED",
  "RESCHEDULED",
  "PROFESSIONAL_EN_ROUTE",
  "IN_PROGRESS",
];

export async function getBookingForRole(bookingId: string, user: { id: string; role: string; professionalProfileId?: string | null }) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: {
      service: { include: { category: true } },
      customer: { select: { id: true, name: true, phone: true, avatarUrl: true } },
      professional: {
        include: {
          user: { select: { id: true, name: true, avatarUrl: true, phone: true } },
        },
      },
      statusHistory: { orderBy: { createdAt: "asc" } },
      quotations: { include: { items: true }, orderBy: { createdAt: "desc" } },
      payment: true,
      review: true,
      city: true,
      locality: true,
    },
  });
  if (!booking) return null;

  const isCustomer = user.id === booking.customerId;
  const isProfessional = !!booking.professionalId && user.professionalProfileId === booking.professionalId;
  const isAdmin = user.role === "ADMIN";
  if (!isCustomer && !isProfessional && !isAdmin) return null;

  // Contact details are only revealed between matched participants.
  return {
    ...booking,
    customerPhone: isProfessional || isAdmin ? booking.customer.phone : null,
    professionalPhone: isCustomer || isAdmin ? booking.professional?.user.phone ?? null : null,
  };
}
