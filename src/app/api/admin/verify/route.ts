import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { z } from "zod";

const schema = z.object({
  professionalId: z.string().min(1),
  decision: z.enum(["VERIFIED", "REJECTED"]),
  note: z.string().max(600).optional(),
  documentIds: z.array(z.string()).optional(),
});

/**
 * Admin verification decision — server-side authorization enforced; the
 * decision, reviewer and note are audit-logged and the professional notified.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    if (!admin) return forbidden("Admins only.");

    const { professionalId, decision, note, documentIds } = schema.parse(await req.json());
    const profile = await db.professionalProfile.findUnique({ where: { id: professionalId } });
    if (!profile) return fail("Professional not found.", 404);

    await db.$transaction(async (tx) => {
      await tx.professionalProfile.update({
        where: { id: professionalId },
        data: {
          verificationStatus: decision,
          verificationNote: note ?? null,
          verifiedAt: decision === "VERIFIED" ? new Date() : null,
          ...(decision === "VERIFIED" ? { profileCompletion: Math.max(profile.profileCompletion, 90) } : {}),
        },
      });
      await tx.professionalDocument.updateMany({
        where: {
          professionalId,
          ...(documentIds?.length ? { id: { in: documentIds } } : { status: "PENDING" }),
        },
        data: {
          status: decision === "VERIFIED" ? "APPROVED" : "REJECTED",
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          reviewNote: note ?? null,
        },
      });
    });

    await audit({
      actorUserId: admin.id,
      action: `VERIFICATION_${decision}`,
      entityType: "professional_profile",
      entityId: professionalId,
      metadata: { note: note ?? null },
    });
    await notify({
      userId: profile.userId,
      type: "VERIFICATION",
      title: decision === "VERIFIED" ? "You are verified on KAAMORA" : "Verification needs attention",
      body:
        decision === "VERIFIED"
          ? "Your documents were approved. The verified badge is now live on your profile."
          : `Your verification was not approved. ${note ?? "Review the notes and resubmit your documents."}`,
      linkUrl: "/professional/settings",
    });

    return ok({ status: decision });
  } catch (err) {
    return handleRouteError(err);
  }
}
