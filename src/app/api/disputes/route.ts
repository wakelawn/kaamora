import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { z } from "zod";

export const disputeSchema = z.object({
  bookingId: z.string().optional(),
  communityRequestId: z.string().optional(),
  reason: z.string().min(10, "Describe the issue in a little detail").max(1000),
  againstUserId: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const body = disputeSchema.parse(await req.json());
    if (!body.bookingId && !body.communityRequestId) {
      return fail("A booking or community request is required.", 422);
    }

    if (body.bookingId) {
      const booking = await db.booking.findUnique({
        where: { id: body.bookingId },
        select: { customerId: true, professionalId: true },
      });
      if (!booking) return fail("Booking not found.", 404);
      const isParticipant =
        booking.customerId === user.id ||
        (user.professionalProfile?.id != null && booking.professionalId === user.professionalProfile.id);
      if (!isParticipant && user.role !== "ADMIN") {
        return forbidden("You are not a participant in this booking.");
      }
    }

    if (body.communityRequestId) {
      const reqRecord = await db.communityRequest.findUnique({
        where: { id: body.communityRequestId },
        include: { participants: { where: { userId: user.id }, select: { id: true } } },
      });
      if (!reqRecord) return fail("Community request not found.", 404);
      const isMember =
        reqRecord.creatorId === user.id ||
        reqRecord.participants.length > 0 ||
        (user.professionalProfile?.id != null && reqRecord.professionalId === user.professionalProfile.id);
      if (!isMember && user.role !== "ADMIN") {
        return forbidden("You are not a participant in this community request.");
      }
    }

    const dispute = await db.dispute.create({
      data: {
        bookingId: body.bookingId ?? null,
        communityRequestId: body.communityRequestId ?? null,
        raisedById: user.id,
        againstUserId: body.againstUserId ?? null,
        reason: body.reason,
        status: "OPEN",
      },
    });

    await audit({
      actorUserId: user.id,
      action: "DISPUTE_RAISED",
      entityType: "dispute",
      entityId: dispute.id,
      metadata: { bookingId: body.bookingId, communityRequestId: body.communityRequestId },
    });

    return ok({ dispute }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "ADMIN") return forbidden("Admins only.");
    const disputes = await db.dispute.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        raisedBy: { select: { name: true, email: true } },
        booking: { select: { code: true, status: true, service: { select: { name: true } } } },
      },
    });
    return ok({ disputes });
  } catch (err) {
    return handleRouteError(err);
  }
}
