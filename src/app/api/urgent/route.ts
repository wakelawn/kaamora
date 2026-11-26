import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { urgentCode, URGENT_ELIGIBLE_CATEGORY_SLUGS } from "@/lib/constants";
import { haversineKm, urgencyBandbox } from "@/lib/geo";
import { notifyManySafe } from "@/features/community/service";
import { bookingCode } from "@/lib/constants";
import { z } from "zod";

const createSchema = z.object({
  categoryId: z.string().min(1),
  serviceId: z.string().optional().nullable(),
  description: z.string().min(10).max(800),
  addressText: z.string().min(6).max(300),
  cityId: z.string().min(1),
  localityId: z.string().optional().nullable(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();

    if (user.role === "PROFESSIONAL") {
      const open = await db.urgentRequest.findMany({
        where: { status: "OPEN", cityId: user.cityId ?? undefined },
        include: { category: { select: { name: true, slug: true } }, locality: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      const mine = await db.urgentRequest.findMany({
        where: { acceptedProfessionalId: user.professionalProfile?.id },
        include: { category: { select: { name: true, slug: true } }, locality: { select: { name: true } }, booking: { select: { id: true, code: true } } },
        orderBy: { updatedAt: "desc" },
      });
      const skillCategoryIds = await db.professionalSkill.findMany({
        where: { professionalId: user.professionalProfile?.id },
        select: { categoryId: true },
      });
      const skillSet = new Set(skillCategoryIds.map((s) => s.categoryId));
      const profLat = user.professionalProfile?.lat;
      const profLng = user.professionalProfile?.lng;
      const profRadius = user.professionalProfile?.serviceRadiusKm ?? 10;
      const eligible = open.filter((u) => {
        if (!skillSet.has(u.categoryId)) return false;
        if (u.lat == null || profLat == null || profLng == null) return true;
        return haversineKm(u.lat, u.lng, profLat, profLng) <= profRadius;
      });
      return ok({ open: eligible, mine, allOpen: open });
    }

    const mine = await db.urgentRequest.findMany({
      where: { customerId: user.id },
      include: { category: { select: { name: true } }, professional: { include: { user: { select: { name: true } } } }, booking: { select: { id: true, code: true, status: true } } },
      orderBy: { createdAt: "desc" },
    });
    return ok({ mine });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") return fail("Only customers can raise urgent requests.", 403);
    if (!rateLimit(`urgent:${clientIp(req)}`, 5, 60_000)) return fail("Too many urgent requests in a minute.", 429);

    const body = createSchema.parse(await req.json());
    const category = await db.serviceCategory.findUnique({ where: { id: body.categoryId } });
    if (!category) return fail("Unknown category.", 422);
    if (!URGENT_ELIGIBLE_CATEGORY_SLUGS.includes(category.slug)) {
      return fail(`FixNow covers urgent ${URGENT_ELIGIBLE_CATEGORY_SLUGS.join(", ").replaceAll("-", " ")} issues. For hazards like fire or gas leaks, call emergency services (112).`, 422);
    }

    const locality = body.localityId ? await db.locality.findUnique({ where: { id: body.localityId } }) : null;
    const lat = body.lat ?? locality?.lat ?? 26.7509;
    const lng = body.lng ?? locality?.lng ?? 94.2037;

    const urgent = await db.urgentRequest.create({
      data: {
        code: urgentCode(),
        customerId: user.id,
        categoryId: body.categoryId,
        serviceId: body.serviceId ?? null,
        description: body.description,
        addressText: body.addressText,
        cityId: body.cityId,
        localityId: body.localityId ?? null,
        lat,
        lng,
        status: "OPEN",
      },
    });

    // Notify eligible nearby professionals with the matching skill
    const skills = await db.professionalSkill.findMany({
      where: { categoryId: body.categoryId },
      include: { professional: { include: { user: { select: { id: true, isActive: true, suspendedAt: true } } } } },
    });
    const eligible = skills
      .filter((s) => s.professional.verificationStatus === "VERIFIED" && s.professional.user.isActive && !s.professional.user.suspendedAt)
      .filter((s) => {
        if (s.professional.lat == null || s.professional.lng == null) return true;
        return haversineKm(lat, lng, s.professional.lat, s.professional.lng) <= s.professional.serviceRadiusKm;
      });
    await notifyManySafe(
      eligible.map((s) => ({
        userId: s.professional.user.id,
        type: "URGENT" as const,
        title: "FixNow — urgent job near you",
        body: `${category.name}: ${body.description.slice(0, 80)}… Accept quickly from Urgent Requests.`,
        linkUrl: "/professional/urgent",
      }))
    );

    return ok({ request: urgent }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Professional accepts an OPEN urgent request — exclusive, race-safe. */
export async function PUT(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "PROFESSIONAL" || !user.professionalProfile) {
      return fail("Only professionals can accept urgent requests.", 403);
    }
    const { id } = await req.json();
    if (typeof id !== "string") return fail("id required.", 422);

    const urgent = await db.urgentRequest.findUnique({ where: { id } });
    if (!urgent) return fail("Urgent request not found.", 404);
    if (urgent.status !== "OPEN") return fail("Another professional already accepted this request.", 409);

    const skill = await db.professionalSkill.findFirst({
      where: { professionalId: user.professionalProfile.id, categoryId: urgent.categoryId },
    });
    if (!skill) return fail("Add this category to your skills first.", 403);

    const profLat = user.professionalProfile.lat;
    const profLng = user.professionalProfile.lng;
    const distanceKm =
      urgent.lat != null && profLat != null && profLng != null
        ? haversineKm(urgent.lat, urgent.lng, profLat, profLng)
        : null;
    const band = urgencyBandbox(distanceKm ?? 20);
    const arrivalWindowMinutes = band === "near" ? 30 : band === "mid" ? 60 : 90;

    // Race-safe acceptance: conditional update on status
    const updated = await db.urgentRequest.updateMany({
      where: { id, status: "OPEN" },
      data: {
        status: "ACCEPTED",
        acceptedProfessionalId: user.professionalProfile.id,
        acceptedAt: new Date(),
        arrivalWindowMinutes,
      },
    });
    if (updated.count === 0) return fail("Another professional already accepted this request.", 409);

    // Create the linked booking in ACCEPTED state; quotation flow proceeds normally.
    const booking = await db.$transaction(async (tx) => {
      const locality = urgent.localityId ? await tx.locality.findUnique({ where: { id: urgent.localityId } }) : null;
      const service = urgent.serviceId ?? (await tx.service.findFirst({ where: { categoryId: urgent.categoryId } }))?.id;
      const b = await tx.booking.create({
        data: {
          code: bookingCode(),
          customerId: urgent.customerId,
          professionalId: user.professionalProfile!.id,
          serviceId: service!,
          categoryId: urgent.categoryId,
          kind: "FIXNOW",
          status: "ACCEPTED",
          problemDescription: `[FixNow ${urgent.code}] ${urgent.description}`,
          addressText: urgent.addressText,
          cityId: urgent.cityId,
          localityId: urgent.localityId,
          lat: urgent.lat,
          lng: urgent.lng,
          acceptedAt: new Date(),
          urgentRequestId: urgent.id,
        },
      });
      await tx.bookingStatusHistory.createMany({
        data: [
          { bookingId: b.id, fromStatus: null, toStatus: "REQUESTED", changedByRole: "CUSTOMER", note: "FixNow urgent request" },
          { bookingId: b.id, fromStatus: "REQUESTED", toStatus: "ACCEPTED", changedByRole: "PROFESSIONAL", changedByUserId: user.id },
        ],
      });
      return b;
    });
    await db.urgentRequest.update({ where: { id }, data: { bookingId: booking.id } });

    await notifyManySafe([
      {
        userId: urgent.customerId,
        type: "URGENT",
        title: "FixNow — professional on the case",
        body: `${user.name} accepted your urgent ${urgent.code}. Estimated arrival window: ${arrivalWindowMinutes} minutes.`,
        linkUrl: "/customer/bookings",
      },
    ]);

    return ok({ accepted: true, arrivalWindowMinutes, bookingId: booking.id });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Professional updates their accepted urgent request (EN_ROUTE / IN_PROGRESS / COMPLETED / CANCELLED). */
export async function PATCH(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id, status } = await req.json();
    if (typeof id !== "string" || typeof status !== "string") return fail("id and status required.", 422);
    if (!["EN_ROUTE", "IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(status)) {
      return fail("Invalid status.", 422);
    }
    const urgent = await db.urgentRequest.findUnique({ where: { id } });
    if (!urgent) return fail("Urgent request not found.", 404);
    if (urgent.acceptedProfessionalId !== user.professionalProfile?.id) {
      return fail("Only the accepting professional can update this request.", 403);
    }
    const allowedFlow: Record<string, string[]> = {
      ACCEPTED: ["EN_ROUTE", "CANCELLED"],
      EN_ROUTE: ["IN_PROGRESS"],
      IN_PROGRESS: ["COMPLETED"],
    };
    if (!allowedFlow[urgent.status]?.includes(status)) {
      return fail(`Cannot move from ${urgent.status} to ${status}.`, 409);
    }
    await db.urgentRequest.update({ where: { id }, data: { status } });
    // mirror onto the linked booking where sensible
    if (urgent.bookingId) {
      const mapping: Record<string, string> = { EN_ROUTE: "PROFESSIONAL_EN_ROUTE", IN_PROGRESS: "IN_PROGRESS", COMPLETED: "COMPLETED", CANCELLED: "CANCELLED" };
      await db.booking.update({ where: { id: urgent.bookingId }, data: { status: mapping[status] } }).catch(() => undefined);
      await db.bookingStatusHistory.create({
        data: { bookingId: urgent.bookingId, toStatus: mapping[status], changedByRole: "PROFESSIONAL", changedByUserId: user.id, note: `FixNow ${urgent.code}` },
      }).catch(() => undefined);
    }
    return ok({ status });
  } catch (err) {
    return handleRouteError(err);
  }
}
