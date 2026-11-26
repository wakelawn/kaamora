import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notifyManySafe } from "@/features/community/service";
import { z } from "zod";

const schema = z.object({
  disputeId: z.string().min(1),
  status: z.enum(["UNDER_REVIEW", "RESOLVED", "REJECTED"]),
  resolution: z.string().max(1000).optional(),
  resumeBooking: z.boolean().optional(),
});

/** Admin dispute arbitration. Every decision is audit-logged. */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    if (!admin) return forbidden("Admins only.");
    const { disputeId, status, resolution, resumeBooking } = schema.parse(await req.json());

    const dispute = await db.dispute.findUnique({ where: { id: disputeId }, include: { booking: true } });
    if (!dispute) return fail("Dispute not found.", 404);

    await db.dispute.update({
      where: { id: disputeId },
      data: {
        status,
        resolution: resolution ?? null,
        resolvedById: admin.id,
        resolvedAt: ["RESOLVED", "REJECTED"].includes(status) ? new Date() : null,
      },
    });

    // Resume or cancel the disputed booking depending on arbitration outcome.
    if (dispute.bookingId && dispute.booking) {
      if (status === "RESOLVED" && resumeBooking) {
        await db.booking.update({ where: { id: dispute.bookingId }, data: { status: "IN_PROGRESS" } });
        await db.bookingStatusHistory.create({
          data: { bookingId: dispute.bookingId, fromStatus: "DISPUTED", toStatus: "IN_PROGRESS", changedByRole: "ADMIN", changedByUserId: admin.id, note: resolution ?? "Dispute resolved — work resumed" },
        });
      } else if (status === "RESOLVED" && !resumeBooking) {
        await db.booking.update({ where: { id: dispute.bookingId }, data: { status: "CANCELLED", cancellationReason: resolution ?? "Cancelled after dispute" } });
        await db.bookingStatusHistory.create({
          data: { bookingId: dispute.bookingId, fromStatus: "DISPUTED", toStatus: "CANCELLED", changedByRole: "ADMIN", changedByUserId: admin.id, note: resolution ?? "Dispute resolved — booking cancelled" },
        });
      }
    }

    await audit({
      actorUserId: admin.id,
      action: `DISPUTE_${status}`,
      entityType: "dispute",
      entityId: disputeId,
      metadata: { resolution: resolution ?? null },
    });
    await notifyManySafe([
      {
        userId: dispute.raisedById,
        type: "SYSTEM",
        title: `Dispute ${status.toLowerCase().replaceAll("_", " ")}`,
        body: resolution ?? "The operations team has updated your dispute.",
        linkUrl: dispute.bookingId ? "/customer/bookings" : "/customer/community",
      },
    ]);

    return ok({ status });
  } catch (err) {
    return handleRouteError(err);
  }
}
