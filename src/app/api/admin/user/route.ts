import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  userId: z.string().min(1),
  action: z.enum(["SUSPEND", "ACTIVATE"]),
  reason: z.string().max(400).optional(),
});

/** Suspend / reinstate abusive accounts. Fully audit-logged. */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    if (!admin) return forbidden("Admins only.");
    const { userId, action, reason } = schema.parse(await req.json());
    if (userId === admin.id) return fail("You cannot suspend your own admin account.", 400);

    const target = await db.user.findUnique({ where: { id: userId } });
    if (!target) return fail("User not found.", 404);
    if (target.role === "ADMIN") return fail("Administrator accounts cannot be suspended from this console.", 403);

    await db.user.update({
      where: { id: userId },
      data: {
        isActive: action === "ACTIVATE",
        suspendedAt: action === "SUSPEND" ? new Date() : null,
      },
    });

    await audit({
      actorUserId: admin.id,
      action: `ACCOUNT_${action}`,
      entityType: "user",
      entityId: userId,
      metadata: { reason: reason ?? null, email: target.email },
    });

    return ok({ status: action === "SUSPEND" ? "suspended" : "active" });
  } catch (err) {
    return handleRouteError(err);
  }
}
