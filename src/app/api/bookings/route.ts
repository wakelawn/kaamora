import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { createBooking, BookingError } from "@/features/bookings/service";
import { createBookingSchema } from "@/schemas/booking";
import { ACTIVE_BOOKING_STATUSES } from "@/features/bookings/list";

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const where =
      user.role === "CUSTOMER"
        ? { customerId: user.id }
        : user.role === "PROFESSIONAL"
          ? { professionalId: user.professionalProfile?.id ?? "none" }
          : {};
    const bookings = await db.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        service: true,
        category: true,
        customer: { select: { name: true } },
        professional: { select: { id: true, headline: true, user: { select: { name: true, avatarUrl: true } } } },
      },
    });
    return ok({ bookings });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") {
      return fail("Only customer accounts can create bookings.", 403);
    }
    const body = createBookingSchema.parse(await req.json());

    const booking = await createBooking({
      customerId: user.id,
      serviceId: body.serviceId,
      addressId: body.addressId ?? null,
      addressText: body.addressText,
      lat: body.lat,
      lng: body.lng,
      cityId: body.cityId,
      localityId: body.localityId ?? null,
      problemDescription: body.problemDescription,
      photosJson: body.photosJson ? JSON.stringify(body.photosJson) : undefined,
      aiConversationId: body.aiConversationId ?? null,
    });

    return ok({ booking, redirectTo: `/customer/bookings/${booking.id}` }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}

// exported for reuse in dashboards
export { ACTIVE_BOOKING_STATUSES };
