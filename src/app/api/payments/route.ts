import { NextRequest } from "next/server";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { confirmDemoPayment, BookingError } from "@/features/bookings/service";

/**
 * Demo-mode payment confirmation. Razorpay test-mode order creation and
 * webhook verification are wired in src/app/api/payments/razorpay/*; without
 * configured keys this endpoint records a clearly-labelled DEMO payment so
 * the booking lifecycle completes end-to-end.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { bookingId } = await req.json();
    if (typeof bookingId !== "string") return fail("bookingId is required.", 422);

    const payment = await confirmDemoPayment(bookingId, user.id);
    return ok({
      payment,
      demoNotice:
        "DEMO payment recorded — no real money moved. Configure Razorpay keys to enable live test-mode payments.",
    });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}
