import { NextRequest } from "next/server";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { performTransition, BookingError } from "@/features/bookings/service";
import { transitionSchema } from "@/schemas/booking";
import { getBookingForRole } from "@/features/bookings/list";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await params;
    const booking = await getBookingForRole(id, {
      id: user.id,
      role: user.role,
      professionalProfileId: user.professionalProfile?.id ?? null,
    });
    if (!booking) return fail("Booking not found or not accessible.", 404);
    return ok({ booking });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await params;
    const action = transitionSchema.parse(await req.json());

    const updated = await performTransition(
      id,
      { id: user.id, role: user.role as "CUSTOMER" | "PROFESSIONAL" | "ADMIN", professionalProfileId: user.professionalProfile?.id ?? null },
      action
    );
    return ok({ booking: updated });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}
