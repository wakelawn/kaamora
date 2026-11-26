import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notifyManySafe } from "@/features/community/service";
import { quotationItemSchema } from "@/schemas/booking";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

const shareSchema = z.object({
  shares: z.array(z.object({ userId: z.string().min(1), shareAmount: z.coerce.number().min(0) })).min(1).max(50),
  items: z.array(quotationItemSchema).min(1).max(40),
  note: z.string().max(600).optional(),
});

/**
 * Community Fix actions on a group request:
 * ASSIGN → SUBMIT_QUOTATION (per-household shares) → participants APPROVE/REJECT
 * their share → START → COMPLETE. All server-side, role-checked.
 */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await params;

    // action schema merge trick is fragile — parse manually
    const raw = await req.json();
    const action = String(raw.action);
    const request = await db.communityRequest.findUnique({
      where: { id },
      include: { participants: true, locality: true },
    });
    if (!request) return fail("Community request not found.", 404);

    switch (action) {
      case "ASSIGN": {
        if (user.role !== "PROFESSIONAL" || !user.professionalProfile) return fail("Only professionals can take group jobs.", 403);
        if (request.professionalId) return fail("A professional is already assigned to this group.", 409);
        const skills = await db.professionalSkill.findFirst({
          where: { professionalId: user.professionalProfile.id, categoryId: request.categoryId },
        });
        if (!skills) return fail("Add this category to your skills before taking the job.", 403);
        await db.$transaction(async (tx) => {
          await tx.communityRequest.update({
            where: { id },
            data: { professionalId: user.professionalProfile!.id, status: "PROFESSIONAL_ASSIGNED" },
          });
        });
        await notifyManySafe(
          request.participants.map((p) => ({
            userId: p.userId,
            type: "COMMUNITY" as const,
            title: "Professional assigned to your group",
            body: `${user.name} accepted “${request.title}”. A group quotation will follow.`,
            linkUrl: "/customer/community",
          }))
        );
        return ok({ status: "PROFESSIONAL_ASSIGNED" });
      }

      case "SUBMIT_QUOTATION": {
        if (request.professionalId !== user.professionalProfile?.id) {
          return fail("Only the assigned professional can submit the group quotation.", 403);
        }
        if (!["PROFESSIONAL_ASSIGNED"].includes(request.status)) {
          return fail("Quotation already submitted for this group.", 409);
        }
        const { shares, items, note } = shareSchema.parse(raw);
        const participantIds = new Set(request.participants.map((p) => p.userId));
        if (!shares.every((s) => participantIds.has(s.userId))) {
          return fail("Every share must belong to a participant of this group.", 422);
        }

        const computed = items.map((it) => ({ ...it, lineTotal: Math.round(it.qty * it.unitPrice * 100) / 100 }));
        const labourTotal = Math.round(computed.filter((i) => i.kind === "LABOUR").reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
        const materialTotal = Math.round(computed.filter((i) => i.kind === "MATERIAL").reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
        const total = Math.round((labourTotal + materialTotal) * 100) / 100;
        const shareSum = Math.round(shares.reduce((s, x) => s + x.shareAmount, 0) * 100) / 100;
        if (Math.abs(shareSum - total) > 1) {
          return fail(`Per-household shares (₹${shareSum}) must add up to the quotation total (₹${total}).`, 422);
        }

        const quotation = await db.$transaction(async (tx) => {
          const q = await tx.quotation.create({
            data: {
              bookingId: null,
              professionalId: user.professionalProfile!.id,
              labourTotal,
              materialTotal,
              total,
              status: "SUBMITTED",
              note: note ?? null,
              validUntil: new Date(Date.now() + 5 * 86400000),
            },
          });
          await tx.quotationItem.createMany({ data: computed.map((i) => ({ quotationId: q.id, ...i })) });
          await tx.quotationShare.createMany({
            data: shares.map((s) => ({
              quotationId: q.id,
              communityRequestId: id,
              participantUserId: s.userId,
              shareAmount: s.shareAmount,
              status: "PENDING",
            })),
          });
          await tx.communityRequest.update({
            where: { id },
            data: { status: "QUOTATION_SUBMITTED", groupQuotationId: q.id },
          });
          return q;
        });

        await notifyManySafe(
          request.participants.map((p) => ({
            userId: p.userId,
            type: "COMMUNITY" as const,
            title: "Group quotation ready",
            body: `₹${shares.find((s) => s.userId === p.userId)?.shareAmount ?? "—"} as your share for “${request.title}”. Approve it to proceed.`,
            linkUrl: "/customer/community",
          }))
        );
        await audit({
          actorUserId: user.id,
          action: "COMMUNITY_QUOTATION_SUBMITTED",
          entityType: "community_request",
          entityId: id,
          metadata: { total, households: shares.length },
        });
        return ok({ quotationId: quotation.id, total }, { status: 201 });
      }

      case "APPROVE_SHARE":
      case "REJECT_SHARE": {
        const decision = action === "APPROVE_SHARE" ? "APPROVED" : "REJECTED";
        if (!request.groupQuotationId) return fail("No group quotation to respond to yet.", 409);
        const share = await db.quotationShare.findUnique({
          where: { quotationId_participantUserId: { quotationId: request.groupQuotationId, participantUserId: user.id } },
        });
        if (!share) return fail("You are not part of this group.", 403);
        if (share.status !== "PENDING") return fail(`You already ${share.status.toLowerCase()} this share.`, 409);

        await db.quotationShare.update({
          where: { id: share.id },
          data: { status: decision, decidedAt: new Date() },
        });

        const all = await db.quotationShare.findMany({ where: { quotationId: request.groupQuotationId } });
        const allApproved = all.every((s) => s.status === "APPROVED");
        const anyRejected = all.some((s) => s.status === "REJECTED");

        if (allApproved) {
          // Group confirmed: materialise one coordinated booking for the group.
          const locality = request.locality;
          const fallbackService = await db.service.findFirst({ where: { categoryId: request.categoryId } });
          if (!fallbackService) return fail("No service exists for this category yet.", 409);
          const booking = await db.$transaction(async (tx) => {
            const b = await tx.booking.create({
              data: {
                code: `KMB-${request.code.replace("CFX-", "")}`,
                customerId: request.creatorId,
                professionalId: request.professionalId,
                serviceId: request.serviceId ?? fallbackService.id,
                categoryId: request.categoryId,
                kind: "COMMUNITY",
                status: "QUOTATION_APPROVED",
                problemDescription: `Community Fix group booking — ${request.title} (${request.currentParticipants} households).`,
                addressText: `${request.locality.name} neighbourhood group`,
                cityId: request.cityId,
                localityId: request.localityId,
                lat: locality?.lat ?? 26.7509,
                lng: locality?.lng ?? 94.2037,
                communityRequestId: request.id,
              },
            });
            await tx.bookingStatusHistory.create({
              data: { bookingId: b.id, toStatus: "QUOTATION_APPROVED", changedByRole: "CUSTOMER", changedByUserId: user.id, note: "All household shares approved" },
            });
            await tx.communityRequest.update({ where: { id }, data: { status: "IN_PROGRESS", bookingId: b.id } });
            await tx.quotation.update({ where: { id: request.groupQuotationId! }, data: { status: "APPROVED" } });
            return b;
          });
          await notifyManySafe(
            request.participants.map((p) => ({
              userId: p.userId,
              type: "COMMUNITY" as const,
              title: "Group booking confirmed",
              body: `All households approved — “${request.title}” is scheduled. Booking ${booking.code}.`,
              linkUrl: "/customer/community",
            }))
          );
          return ok({ groupStatus: "IN_PROGRESS", bookingId: booking.id });
        }
        if (anyRejected) {
          await db.communityRequest.update({ where: { id }, data: { status: "PROFESSIONAL_ASSIGNED" } });
          await db.quotation.update({ where: { id: request.groupQuotationId }, data: { status: "REJECTED" } }).catch(() => undefined);
        }
        return ok({ share: decision });
      }

      case "START": {
        if (request.professionalId !== user.professionalProfile?.id) return fail("Only the assigned professional can start work.", 403);
        if (request.status !== "IN_PROGRESS" && request.status !== "QUOTATION_SUBMITTED" && request.status !== "PROFESSIONAL_ASSIGNED") {
          return fail(`Cannot start from ${request.status}.`, 409);
        }
        // require confirmed quotation (all shares approved) OR professional proceeding after rejection adjustments
        await db.communityRequest.update({ where: { id }, data: { status: "IN_PROGRESS" } });
        if (request.bookingId) {
          await db.booking.update({ where: { id: request.bookingId }, data: { status: "IN_PROGRESS" } });
          await db.bookingStatusHistory.create({
            data: { bookingId: request.bookingId, fromStatus: "QUOTATION_APPROVED", toStatus: "IN_PROGRESS", changedByRole: "PROFESSIONAL", changedByUserId: user.id, note: "Community group work started" },
          });
        }
        return ok({ status: "IN_PROGRESS" });
      }

      case "COMPLETE": {
        if (request.professionalId !== user.professionalProfile?.id) return fail("Only the assigned professional can complete.", 403);
        if (request.status !== "IN_PROGRESS") return fail("Start the job before completing.", 409);
        await db.communityRequest.update({ where: { id }, data: { status: "COMPLETED" } });
        if (request.bookingId) {
          await db.booking.update({ where: { id: request.bookingId }, data: { status: "COMPLETED", completedAt: new Date() } });
          await db.bookingStatusHistory.create({
            data: { bookingId: request.bookingId, fromStatus: "IN_PROGRESS", toStatus: "COMPLETED", changedByRole: "PROFESSIONAL", changedByUserId: user.id, note: "Community group completed" },
          });
        }
        await notifyManySafe(
          request.participants.map((p) => ({
            userId: p.userId,
            type: "COMMUNITY" as const,
            title: "Group job completed",
            body: `“${request.title}” is complete. Confirm your share payment from Community Fix.`,
            linkUrl: "/customer/community",
          }))
        );
        return ok({ status: "COMPLETED" });
      }

      case "CANCEL": {
        if (request.creatorId !== user.id && user.role !== "ADMIN") {
          return fail("Only the creator (or an admin) can cancel the group.", 403);
        }
        await db.communityRequest.update({
          where: { id },
          data: { status: "CANCELLED" },
        });
        await notifyManySafe(
          request.participants
            .filter((p) => p.userId !== user.id)
            .map((p) => ({
              userId: p.userId,
              type: "COMMUNITY" as const,
              title: "Group cancelled",
              body: `“${request.title}” was cancelled by the creator.`,
              linkUrl: "/customer/community",
            }))
        );
        return ok({ status: "CANCELLED" });
      }

      default:
        return fail("Unknown action.", 422);
    }
  } catch (err) {
    return handleRouteError(err);
  }
}
