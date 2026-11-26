import "server-only";
import { db } from "@/lib/db";
import { bookingCode } from "@/lib/constants";
import { canTransition, type BookingStatus, type Role } from "@/lib/constants";
import { notify } from "@/lib/notify";
import { audit } from "@/lib/audit";

// ─── Booking creation ────────────────────────────────────────────────────────

export type CreateBookingInput = {
  customerId: string;
  serviceId: string;
  addressId?: string | null;
  addressText: string;
  lat: number;
  lng: number;
  cityId: string;
  localityId?: string | null;
  problemDescription: string;
  photosJson?: string;
  aiConversationId?: string | null;
  preferredSlot?: string | null; // ISO string, informational at request stage
};

const ACTIVE_STATUSES: BookingStatus[] = [
  "REQUESTED", "ACCEPTED", "QUOTATION_SUBMITTED", "QUOTATION_APPROVED",
  "SCHEDULED", "RESCHEDULED", "PROFESSIONAL_EN_ROUTE", "IN_PROGRESS",
];

export async function createBooking(input: CreateBookingInput) {
  const service = await db.service.findUnique({
    where: { id: input.serviceId },
    include: { category: true },
  });
  if (!service || !service.isActive) throw new BookingError("This service is not available.", 404);

  // Duplicate prevention: one active standard booking per customer per service.
  const duplicate = await db.booking.findFirst({
    where: {
      customerId: input.customerId,
      serviceId: input.serviceId,
      status: { in: ACTIVE_STATUSES },
    },
  });
  if (duplicate) {
    throw new BookingError(
      `You already have an active booking for this service (${duplicate.code}). Track it from My Bookings.`,
      409
    );
  }

  const booking = await db.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        code: bookingCode(),
        customerId: input.customerId,
        serviceId: service.id,
        categoryId: service.categoryId,
        kind: "STANDARD",
        status: "REQUESTED",
        problemDescription: input.problemDescription,
        photosJson: input.photosJson ?? "[]",
        addressText: input.addressText,
        cityId: input.cityId,
        localityId: input.localityId,
        lat: input.lat,
        lng: input.lng,
        addressId: input.addressId ?? null,
        aiConversationId: input.aiConversationId ?? null,
      },
    });
    await tx.bookingStatusHistory.create({
      data: { bookingId: created.id, fromStatus: null, toStatus: "REQUESTED", changedByRole: "CUSTOMER", changedByUserId: input.customerId },
    });
    return created;
  });

  // Notify matching professionals (best-effort, after the transaction).
  const skills = await db.professionalSkill.findMany({
    where: { categoryId: service.categoryId },
    include: {
      professional: {
        include: { user: { select: { id: true, isActive: true, suspendedAt: true } } },
      },
    },
  });
  await notifyManySafe(
    skills
      .filter((s) => s.professional.verificationStatus === "VERIFIED" && s.professional.user.isActive && !s.professional.user.suspendedAt)
      .map((s) => ({
        userId: s.professional.user.id,
        type: "BOOKING" as const,
        title: "New job request nearby",
        body: `${service.category.name}: ${service.name} — ${input.addressText}. (${booking.code})`,
        linkUrl: "/professional/jobs",
      }))
  );

  return booking;
}

// ─── State machine executor ──────────────────────────────────────────────────

export class BookingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export type TransitionAction =
  | { to: "ACCEPTED" }
  | { to: "REJECTED"; note?: string }
  | { to: "CANCELLED"; note?: string }
  | { to: "SCHEDULED"; scheduledAt: string }
  | { to: "RESCHEDULED"; scheduledAt: string; note?: string }
  | { to: "PROFESSIONAL_EN_ROUTE" }
  | { to: "IN_PROGRESS" }
  | { to: "COMPLETED"; photosJson?: string[] }
  | { to: "PAYMENT_CONFIRMED" }
  | { to: "REVIEWED" }
  | { to: "DISPUTED"; note?: string };

/**
 * Server-side, role-checked booking transition. Participants only; ADMIN can
 * arbitrate out of DISPUTED. Every change writes history + notifications.
 */
export async function performTransition(
  bookingId: string,
  actor: { id: string; role: Role; professionalProfileId?: string | null },
  action: TransitionAction
) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { id: true } },
      professional: { include: { user: { select: { id: true } } } },
      service: { include: { category: true } },
    },
  });
  if (!booking) throw new BookingError("Booking not found.", 404);

  const isCustomer = actor.id === booking.customer.id;
  // A professional either owns the booking or is accepting an unassigned one —
  // acceptance additionally requires the matching skill category.
  const isProfessional =
    (!!booking.professional && actor.professionalProfileId === booking.professional.id) ||
    (booking.professionalId == null &&
      actor.role === "PROFESSIONAL" &&
      Boolean(
        actor.professionalProfileId &&
          (await db.professionalSkill.findFirst({
            where: { professionalId: actor.professionalProfileId, categoryId: booking.categoryId },
          }))
      ));
  const isAdmin = actor.role === "ADMIN";
  if (!isCustomer && !isProfessional && !isAdmin) {
    throw new BookingError("You are not a participant in this booking.", 403);
  }

  // Payment gate: COMPLETED → PAYMENT_CONFIRMED requires a PAID payment record.
  if (action.to === "PAYMENT_CONFIRMED") {
    if (!isCustomer) throw new BookingError("Only the customer can confirm payment.", 403);
    const payment = await db.payment.findUnique({ where: { bookingId: booking.id } });
    if (!payment || payment.status !== "PAID") {
      throw new BookingError("Complete the payment before confirming it on the booking.", 409);
    }
  }

  // Review gate: PAYMENT_CONFIRMED → REVIEWED requires a review record.
  if (action.to === "REVIEWED") {
    if (!isCustomer) throw new BookingError("Only the customer can submit the review.", 403);
    const review = await db.review.findUnique({ where: { bookingId: booking.id } });
    if (!review) throw new BookingError("Submit your review first.", 409);
  }

  const role = isCustomer ? "CUSTOMER" : isProfessional ? "PROFESSIONAL" : "ADMIN";
  if (!canTransition(booking.status as BookingStatus, action.to, role)) {
    throw new BookingError(
      `Cannot move this booking from ${booking.status} to ${action.to} as ${role}.`,
      409
    );
  }

  const scheduled = "scheduledAt" in action && action.scheduledAt ? new Date(action.scheduledAt) : null;
  if (scheduled && Number.isNaN(scheduled.getTime())) {
    throw new BookingError("Invalid appointment date.", 422);
  }

  const updated = await db.$transaction(async (tx) => {
    const data: Record<string, unknown> = { status: action.to };
    if (action.to === "ACCEPTED") {
      data.acceptedAt = new Date();
      // Accepting an unassigned request assigns the accepting professional.
      if (!booking.professionalId && actor.professionalProfileId) {
        data.professionalId = actor.professionalProfileId;
      }
    }
    if (scheduled && action.to === "SCHEDULED") data.scheduledAt = scheduled;
    if (scheduled && action.to === "RESCHEDULED") {
      data.scheduledAt = scheduled;
      data.rescheduledFrom = booking.scheduledAt;
    }
    if (action.to === "PROFESSIONAL_EN_ROUTE") data.scheduledAt = booking.scheduledAt ?? new Date();
    if (action.to === "COMPLETED") {
      data.completedAt = new Date();
      if (action.photosJson?.length) data.photosJson = JSON.stringify(action.photosJson);
    }
    if (action.to === "PAYMENT_CONFIRMED") data.paymentConfirmedAt = new Date();
    if (action.to === "CANCELLED") data.cancellationReason = action.note ?? null;

    const result = await tx.booking.update({ where: { id: booking.id }, data });

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: action.to,
        changedByRole: role,
        changedByUserId: actor.id,
        note: "note" in action ? action.note ?? null : null,
      },
    });

    // Professional counters update on completion
    if (action.to === "COMPLETED" && booking.professionalId) {
      await tx.professionalProfile.update({
        where: { id: booking.professionalId },
        data: { completedJobsCount: { increment: 1 } },
      });
    }

    return result;
  });

  // Notifications for the counterparty
  const notifyTargets: Array<{ userId: string; title: string; body: string; link: string }> = [];
  if (role === "CUSTOMER" && booking.professional?.user.id) {
    notifyTargets.push({
      userId: booking.professional.user.id,
      title: `Booking ${booking.code}: ${booking.status} → ${action.to}`,
      body: `${booking.service.name} at ${booking.addressText}.`,
      link: "/professional/my-jobs",
    });
  } else {
    notifyTargets.push({
      userId: booking.customer.id,
      title: `Booking ${booking.code}: ${booking.status} → ${action.to}`,
      body: `${booking.service.name} at ${booking.addressText}.`,
      link: "/customer/bookings",
    });
  }
  if (isAdmin && booking.customer.id !== actor.id) {
    notifyTargets.push({
      userId: booking.customer.id,
      title: `Booking ${booking.code} updated by KAAMORA support`,
      body: `Status: ${action.to}.`,
      link: "/customer/bookings",
    });
  }
  await notifyManySafe(
    notifyTargets.map((n) => ({ userId: n.userId, type: "BOOKING" as const, title: n.title, body: n.body, linkUrl: n.link }))
  );

  await audit({
    actorUserId: actor.id,
    action: `BOOKING_${action.to}`,
    entityType: "booking",
    entityId: booking.id,
    metadata: { from: booking.status, to: action.to },
  });

  return updated;
}

// ─── Quotations ──────────────────────────────────────────────────────────────

export type QuotationItemInput = { kind: "LABOUR" | "MATERIAL"; description: string; qty: number; unitPrice: number };

export async function submitQuotation(
  bookingId: string,
  actor: { professionalProfileId: string; userId: string },
  items: QuotationItemInput[],
  note?: string,
  validDays = 3
) {
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new BookingError("Booking not found.", 404);
  if (booking.professionalId !== actor.professionalProfileId) {
    throw new BookingError("You can only quote on your own jobs.", 403);
  }
  if (booking.status !== "ACCEPTED") {
    throw new BookingError(
      booking.status === "QUOTATION_SUBMITTED"
        ? "A quotation was already submitted for this booking."
        : "Quotations can be submitted after you accept the job.",
      409
    );
  }
  if (items.length === 0) throw new BookingError("Add at least one line item.", 422);

  // All arithmetic computed here — never on the client.
  const computed = items.map((it) => ({ ...it, lineTotal: round2(it.qty * it.unitPrice) }));
  const labourTotal = round2(computed.filter((i) => i.kind === "LABOUR").reduce((s, i) => s + i.lineTotal, 0));
  const materialTotal = round2(computed.filter((i) => i.kind === "MATERIAL").reduce((s, i) => s + i.lineTotal, 0));

  const quotation = await db.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        bookingId: booking.id,
        professionalId: actor.professionalProfileId,
        labourTotal,
        materialTotal,
        total: round2(labourTotal + materialTotal),
        status: "SUBMITTED",
        note: note ?? null,
        validUntil: new Date(Date.now() + validDays * 86400000),
      },
    });
    await tx.quotationItem.createMany({ data: computed.map((i) => ({ quotationId: q.id, ...i })) });
    await tx.booking.update({ where: { id: booking.id }, data: { status: "QUOTATION_SUBMITTED" } });
    await tx.bookingStatusHistory.create({
      data: { bookingId: booking.id, fromStatus: booking.status, toStatus: "QUOTATION_SUBMITTED", changedByRole: "PROFESSIONAL", changedByUserId: actor.userId },
    });
    return q;
  });

  await notify({
    userId: booking.customerId,
    type: "BOOKING",
    title: "Quotation ready to review",
    body: `₹${quotation.total} for ${booking.code} — approve to schedule the visit.`,
    linkUrl: "/customer/bookings",
  });
  return quotation;
}

export async function decideQuotation(
  quotationId: string,
  actor: { id: string; role: Role },
  decision: "APPROVED" | "REJECTED"
) {
  const quotation = await db.quotation.findUnique({
    where: { id: quotationId },
    include: { booking: { include: { customer: true } } },
  });
  if (!quotation || !quotation.booking) throw new BookingError("Quotation not found.", 404);
  if (actor.id !== quotation.booking.customer.id) {
    throw new BookingError("Only the booking's customer can decide on quotations.", 403);
  }
  if (quotation.status !== "SUBMITTED") throw new BookingError(`This quotation was already ${quotation.status.toLowerCase()}.`, 409);

  const targetBookingId: string = quotation.booking.id;
  await db.$transaction(async (tx) => {
    await tx.quotation.update({ where: { id: quotation.id }, data: { status: decision } });
    if (decision === "APPROVED") {
      await tx.booking.update({ where: { id: targetBookingId }, data: { status: "QUOTATION_APPROVED" } });
      await tx.bookingStatusHistory.create({
        data: { bookingId: targetBookingId, fromStatus: "QUOTATION_SUBMITTED", toStatus: "QUOTATION_APPROVED", changedByRole: "CUSTOMER", changedByUserId: actor.id },
      });
    }
  });

  if (quotation.booking.professionalId) {
    const prof = await db.professionalProfile.findUnique({
      where: { id: quotation.booking.professionalId },
      select: { userId: true },
    });
    if (prof) {
      await notify({
        userId: prof.userId,
        type: "BOOKING",
        title: decision === "APPROVED" ? "Quotation approved" : "Quotation rejected",
        body: `Booking ${quotation.booking.code}: ${decision === "APPROVED" ? "customer approved — schedule the visit." : "customer rejected your quotation."}`,
        linkUrl: decision === "APPROVED" ? "/professional/my-jobs" : "/professional/quotations",
      }).catch(() => undefined);
    }
  }
  return { ok: true };
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export async function submitReview(
  bookingId: string,
  actor: { id: string; role: Role },
  rating: number,
  comment: string
) {
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new BookingError("Booking not found.", 404);
  if (actor.id !== booking.customerId) throw new BookingError("Only the customer can review.", 403);
  if (booking.status !== "PAYMENT_CONFIRMED") {
    throw new BookingError("Confirm payment first — reviews open after payment confirmation.", 409);
  }
  const existing = await db.review.findUnique({ where: { bookingId } });
  if (existing) throw new BookingError("You already reviewed this booking.", 409);
  if (!booking.professionalId) throw new BookingError("No professional assigned.", 409);

  const review = await db.$transaction(async (tx) => {
    const r = await tx.review.create({
      data: { bookingId, customerId: actor.id, professionalId: booking.professionalId!, rating, comment },
    });
    await tx.booking.update({ where: { id: bookingId }, data: { status: "REVIEWED" } });
    await tx.bookingStatusHistory.create({
      data: { bookingId, fromStatus: "PAYMENT_CONFIRMED", toStatus: "REVIEWED", changedByRole: "CUSTOMER", changedByUserId: actor.id },
    });
    // Recompute professional aggregate rating from source of truth
    const agg = await tx.review.aggregate({
      where: { professionalId: booking.professionalId! },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await tx.professionalProfile.update({
      where: { id: booking.professionalId! },
      data: {
        avgRating: Math.round((agg._avg.rating ?? 0) * 10) / 10,
        ratingCount: agg._count.rating,
      },
    });
    return r;
  });

  await audit({
    actorUserId: actor.id,
    action: "REVIEW_SUBMITTED",
    entityType: "review",
    entityId: review.id,
    metadata: { rating },
  });
  return review;
}

// ─── Payments (demo mode; Razorpay interface arrives with keys) ─────────────

export async function confirmDemoPayment(bookingId: string, payerId: string) {
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new BookingError("Booking not found.", 404);
  if (booking.customerId !== payerId) throw new BookingError("Only the booking customer can pay.", 403);
  if (booking.status !== "COMPLETED") {
    throw new BookingError("Payments open once the professional marks the job completed.", 409);
  }
  const existing = await db.payment.findUnique({ where: { bookingId } });
  if (existing && existing.status === "PAID") throw new BookingError("This booking is already paid.", 409);

  const quotation = await db.quotation.findFirst({
    where: { bookingId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
  });
  if (!quotation) throw new BookingError("No approved quotation found for this booking.", 409);

  const payee = booking.professionalId
    ? (await db.professionalProfile.findUnique({ where: { id: booking.professionalId }, select: { userId: true } }))?.userId
    : null;

  const payment = await db.payment.upsert({
    where: { bookingId },
    create: {
      bookingId,
      payerId,
      payeeId: payee ?? null,
      amount: quotation.total,
      method: "DEMO",
      status: "PAID",
      isDemo: true,
      idempotencyKey: `demo-${booking.code}`,
      providerOrderId: `demo_order_${booking.code}`,
      providerPaymentId: `demo_pay_${Date.now().toString(36)}`,
    },
    update: { status: "PAID" },
  });

  await audit({
    actorUserId: payerId,
    action: "PAYMENT_DEMO_CONFIRMED",
    entityType: "payment",
    entityId: payment.id,
    metadata: { bookingId, amount: payment.amount, method: "DEMO" },
  });
  return payment;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

async function notifyManySafe(items: Array<{ userId: string; type: "BOOKING" | "COMMUNITY" | "URGENT" | "PAYMENT" | "SYSTEM" | "VERIFICATION"; title: string; body: string; linkUrl?: string }>) {
  try {
    await db.notification.createMany({ data: items });
  } catch (err) {
    console.error("[notifications] failed:", err);
  }
}
