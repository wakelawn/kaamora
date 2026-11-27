import { NextRequest } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { resetConfirmSchema } from "@/schemas/auth";
import { ok, fail, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { ROLES, type Role } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    if (!rateLimit(`reset-confirm:${clientIp(req)}`, 10, 60_000)) {
      return fail("Too many attempts. Please wait a minute.", 429);
    }
    const { token, password } = resetConfirmSchema.parse(await req.json());

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const record = await db.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!record) return fail("This reset link is invalid or has expired. Request a new one.", 400);

    const user = await db.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(password) },
    });
    await db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    if (!user.isActive || user.suspendedAt) {
      return fail("This account has been suspended. Contact KAAMORA support.", 403);
    }
    await setSessionCookie({ sub: user.id, role: user.role as Role, email: user.email, name: user.name });

    const redirectTo = user.role === "ADMIN" ? "/admin" : user.role === "PROFESSIONAL" ? "/professional" : "/customer";
    return ok({ success: true, redirectTo });
  } catch (err) {
    return handleRouteError(err);
  }
}
