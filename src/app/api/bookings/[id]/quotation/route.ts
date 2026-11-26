import { NextRequest } from "next/server";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { submitQuotation, decideQuotation, BookingError } from "@/features/bookings/service";
import { submitQuotationSchema, decideQuotationSchema } from "@/schemas/booking";
import type { Role } from "@/lib/constants";

type Params = { params: Promise<{ id: string }> };

/** Professional submits a quotation for a booking they accepted. */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "PROFESSIONAL" || !user.professionalProfile) {
      return fail("Only professionals can submit quotations.", 403);
    }
    const { id } = await params;
    const body = submitQuotationSchema.parse(await req.json());

    const quotation = await submitQuotation(
      id,
      { professionalProfileId: user.professionalProfile.id, userId: user.id },
      body.items,
      body.note,
      body.validDays
    );
    return ok({ quotation }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}

/** Customer approves or rejects the latest quotation. */
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await params;
    const body = decideQuotationSchema.parse(await req.json());

    // quotationId must belong to this booking
    const { db } = await import("@/lib/db");
    const quotation = await db.quotation.findUnique({ where: { id: body.quotationId } });
    if (!quotation || quotation.bookingId !== id) {
      return fail("Quotation does not belong to this booking.", 404);
    }

    await decideQuotation(body.quotationId, { id: user.id, role: user.role as Role }, body.decision);
    return ok({ success: true, decision: body.decision });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    return handleRouteError(err);
  }
}
