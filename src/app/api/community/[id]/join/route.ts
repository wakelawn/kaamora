import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { notifyManySafe } from "@/features/community/service";

type Params = { params: Promise<{ id: string }> };

/** Join an open community request (idempotent). */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") return fail("Only customers join community groups.", 403);
    const { id } = await params;
    const { addressText } = await req.json().catch(() => ({ addressText: "" }));

    const request = await db.communityRequest.findUnique({ where: { id } });
    if (!request) return fail("Community request not found.", 404);
    if (!["OPEN", "GROUPED"].includes(request.status)) {
      return fail("This group is no longer accepting participants.", 409);
    }
    if (request.deadline.getTime() < Date.now()) {
      return fail("The join deadline for this group has passed.", 409);
    }

    const existing = await db.communityParticipant.findUnique({
      where: { requestId_userId: { requestId: id, userId: user.id } },
    });
    if (existing) return fail("You have already joined this group.", 409);

    if (request.currentParticipants >= request.targetParticipants) {
      return fail("This group is full.", 409);
    }

    await db.$transaction(async (tx) => {
      await tx.communityParticipant.create({
        data: { requestId: id, userId: user.id, addressText: String(addressText ?? "").slice(0, 200) },
      });
      await tx.communityRequest.update({
        where: { id },
        data: {
          currentParticipants: { increment: 1 },
          ...(request.currentParticipants + 1 >= request.targetParticipants && request.status === "OPEN"
            ? { status: "GROUPED" }
            : {}),
        },
      });
    });

    // Notify the creator + newly-relevant professionals
    const creator = await db.user.findUnique({ where: { id: request.creatorId }, select: { id: true } });
    if (creator && creator.id !== user.id) {
      await notifyManySafe([
        {
          userId: creator.id,
          type: "COMMUNITY",
          title: "A neighbour joined your group",
          body: `${user.name} joined “${request.title}” (${request.currentParticipants + 1}/${request.targetParticipants}).`,
          linkUrl: "/customer/community",
        },
      ]);
    }

    return ok({ joined: true }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
