import { NextRequest } from "next/server";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { submitReview, BookingError } from "@/features/bookings/service";
import { reviewSchema } from "@/schemas/booking";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") return fail("Only customers can submit reviews.", 403);
    const { id } = await params;
    const body = reviewSchema.parse(await req.json());

    const review = await submitReview(id, { id: user.id, role: user.role }, body.rating, body.comment ?? "");
    return ok({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}
