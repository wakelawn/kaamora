import { NextRequest } from "next/server";
import { createHash, randomBytes } from "crypto";
import { db } from "@/lib/db";
import { resetRequestSchema } from "@/schemas/auth";
import { ok, fail, handleRouteError, rateLimit, clientIp } from "@/lib/api";

/**
 * Password reset step 1. No SMS/email provider is configured in the sandbox,
 * so in DEMO MODE the reset link is returned in the response and clearly
 * labelled. In production, wire this to an email provider and remove the
 * token from the response body.
 */
export async function POST(req: NextRequest) {
  try {
    if (!rateLimit(`reset:${clientIp(req)}`, 5, 60_000)) {
      return fail("Too many reset attempts. Please wait a minute.", 429);
    }
    const { email } = resetRequestSchema.parse(await req.json());
    const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    // Do not reveal whether the account exists.
    if (!user) {
      return ok({ success: true, message: "If that email is registered, a reset link has been created." });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await db.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60_000) },
    });

    const isDev = process.env.NODE_ENV !== "production";
    return ok({
      success: true,
      message: "If that email is registered, a reset link has been created.",
      ...(isDev && {
        demoResetUrl: `/reset-password?token=${token}`,
        demoNotice:
          "DEMO MODE: no email/SMS provider is configured, so the reset link is shown here in development.",
      }),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
