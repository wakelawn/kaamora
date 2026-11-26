import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { communityCode } from "@/lib/constants";
import { z } from "zod";

const createSchema = z.object({
  categoryId: z.string().min(1),
  serviceId: z.string().optional().nullable(),
  cityId: z.string().min(1),
  localityId: z.string().min(1),
  title: z.string().min(8, "Give the group a clear title").max(140),
  description: z.string().min(15).max(1200),
  targetParticipants: z.coerce.number().int().min(2).max(50),
  deadlineDays: z.coerce.number().int().min(1).max(30).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const cityId = req.nextUrl.searchParams.get("cityId") ?? undefined;

    const [open, mine] = await Promise.all([
      db.communityRequest.findMany({
        where: {
          status: { in: ["OPEN", "GROUPED", "PROFESSIONAL_ASSIGNED", "QUOTATION_SUBMITTED"] },
          ...(cityId ? { cityId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          category: { select: { name: true, slug: true } },
          locality: { select: { name: true } },
          city: { select: { name: true } },
          participants: { select: { userId: true } },
        },
      }),
      db.communityParticipant.findMany({
        where: { userId: user.id },
        include: {
          request: {
            include: {
              category: { select: { name: true, slug: true } },
              locality: { select: { name: true } },
              city: { select: { name: true } },
            },
          },
        },
        orderBy: { joinedAt: "desc" },
      }),
    ]);

    // Enrich "mine" with the participant's individual share of the group quotation.
    const mineEnriched = await Promise.all(
      mine.map(async (m) => {
        let shareApproved: boolean | null = null;
        let shareAmount: number | null = null;
        if (m.request.groupQuotationId) {
          const share = await db.quotationShare.findUnique({
            where: {
              quotationId_participantUserId: { quotationId: m.request.groupQuotationId, participantUserId: user.id },
            },
          });
          shareApproved = share?.status === "APPROVED" ? true : share?.status === "REJECTED" ? false : null;
          shareAmount = share?.shareAmount ?? null;
        }
        return {
          ...m,
          isCreator: m.request.creatorId === user.id,
          shareApproved,
          shareAmount,
        };
      })
    );

    return ok({
      open: open.map((r) => ({
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        status: r.status,
        targetParticipants: r.targetParticipants,
        currentParticipants: r.currentParticipants,
        deadline: r.deadline,
        category: r.category,
        locality: r.locality,
        city: r.city,
        joined: r.participants.some((p) => p.userId === user.id),
      })),
      mine: mineEnriched,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") return fail("Only customers can create community requests.", 403);
    if (!rateLimit(`community:${clientIp(req)}`, 8, 60_000)) return fail("Too many requests — slow down a little.", 429);

    const body = createSchema.parse(await req.json());
    const locality = await db.locality.findUnique({ where: { id: body.localityId } });
    if (!locality || locality.cityId !== body.cityId) return fail("Locality does not match the city.", 422);

    const request = await db.$transaction(async (tx) => {
      const created = await tx.communityRequest.create({
        data: {
          code: communityCode(),
          creatorId: user.id,
          categoryId: body.categoryId,
          serviceId: body.serviceId ?? null,
          cityId: body.cityId,
          localityId: body.localityId,
          title: body.title,
          description: body.description,
          targetParticipants: body.targetParticipants,
          currentParticipants: 1,
          deadline: new Date(Date.now() + (body.deadlineDays ?? 7) * 86400000),
          status: "OPEN",
        },
      });
      await tx.communityParticipant.create({
        data: { requestId: created.id, userId: user.id, addressText: "" },
      });
      return created;
    });

    return ok({ request, shareUrl: `/customer/community?join=${request.code}` }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
