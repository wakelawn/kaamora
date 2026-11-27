import { NextRequest } from "next/server";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";

/**
 * Razorpay test-mode interface. With RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET set
 * in the environment, this creates a real Razorpay order via the REST API.
 * Without keys it returns a clearly-labelled DEMO order so the flow stays
 * testable — it never pretends an external service was configured.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { bookingId } = await req.json();
    if (typeof bookingId !== "string") return fail("bookingId required.", 422);

    const booking = await db.booking.findUnique({ where: { id: bookingId } });
    if (!booking || booking.customerId !== user.id) return fail("Booking not found.", 404);

    const quotation = await db.quotation.findFirst({
      where: { bookingId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
    });
    if (!quotation) return fail("No approved quotation to pay for.", 409);

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const receipt = `kaamora_${booking.code}`;

    if (keyId && keySecret) {
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        },
        body: JSON.stringify({
          amount: Math.round(quotation.total * 100), // paise
          currency: "INR",
          receipt,
          notes: { bookingCode: booking.code, customerId: user.id },
        }),
      });
      if (!res.ok) {
        return fail("Razorpay order creation failed — check your test-mode keys.", 502);
      }
      const order = (await res.json()) as { id: string; amount: number };
      return ok({
        mode: "razorpay",
        orderId: order.id,
        amount: order.amount,
        currency: "INR",
        keyId, // publishable key id — safe for client-side checkout
        bookingCode: booking.code,
      });
    }

    // DEMO fallback order
    return ok({
      mode: "demo",
      orderId: `demo_order_${randomBytes(8).toString("hex")}`,
      amount: Math.round(quotation.total * 100),
      currency: "INR",
      bookingCode: booking.code,
      demoNotice: "RAZORPAY keys are not configured — this is a simulated order for the buildathon demo.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

/**
 * Signature verification (webhook + client callback share this logic).
 * HMAC-SHA256 of `razorpay_order_id|razorpay_payment_id` with the secret.
 * Idempotent: paying the same booking twice is rejected.
 */
export async function PUT(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();

    const booking = await db.booking.findUnique({ where: { id: bookingId } });
    if (!booking || booking.customerId !== user.id) return fail("Booking not found.", 404);

    const existing = await db.payment.findUnique({ where: { bookingId } });
    if (existing?.status === "PAID") {
      return ok({ paid: true, idempotent: true });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const quotation = await db.quotation.findFirst({ where: { bookingId, status: "APPROVED" }, orderBy: { createdAt: "desc" } });
    if (!quotation) return fail("No approved quotation.", 409);

    if (keySecret) {
      if (
        typeof razorpayOrderId !== "string" ||
        typeof razorpayPaymentId !== "string" ||
        typeof razorpaySignature !== "string" ||
        !razorpayOrderId ||
        !razorpayPaymentId ||
        !razorpaySignature
      ) {
        return fail("Missing Razorpay payment signature fields.", 400);
      }
      const expected = createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
      const expectedBuf = Buffer.from(expected, "hex");
      const providedBuf = Buffer.from(razorpaySignature, "hex");
      const verified =
        expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
      if (!verified) return fail("Payment signature verification failed.", 400);
    }

    await db.payment.upsert({
      where: { bookingId },
      create: {
        bookingId,
        payerId: user.id,
        payeeId: booking.professionalId
          ? (await db.professionalProfile.findUnique({ where: { id: booking.professionalId }, select: { userId: true } }))?.userId
          : null,
        amount: quotation.total,
        method: "RAZORPAY",
        status: "PAID",
        isDemo: !keySecret,
        idempotencyKey: `rzp-${booking.code}`,
        providerOrderId: razorpayOrderId ?? null,
        providerPaymentId: razorpayPaymentId ?? null,
        signature: razorpaySignature ?? null,
      },
      update: { status: "PAID", providerPaymentId: razorpayPaymentId ?? null },
    });

    return ok({ paid: true, isDemo: !keySecret, demoNotice: keySecret ? undefined : "DEMO payment recorded — configure Razorpay keys for live test mode." });
  } catch (err) {
    return handleRouteError(err);
  }
}
