import { NextRequest } from "next/server";
import path from "path";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { onboardingSchema } from "@/schemas/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";

/** Professional onboarding: profile, skills, availability, verification documents. */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireRole("PROFESSIONAL");
    if (!user) return forbidden("Only professional accounts can complete onboarding.");
    if (!user.professionalProfile) return fail("Profile record missing. Contact support.", 409);

    const body = onboardingSchema.parse(await req.json());

    const city = await db.city.findUnique({ where: { id: body.cityId } });
    if (!city) return fail("Unknown city.");
    const locality = await db.locality.findUnique({ where: { id: body.localityId } });
    if (!locality || locality.cityId !== city.id) return fail("Locality does not belong to the selected city.");

    const categories = await db.serviceCategory.findMany({ where: { id: { in: body.skillCategoryIds } } });
    if (categories.length !== body.skillCategoryIds.length) return fail("Unknown service category in skills.");

    const availability = body.availability.filter((a) => a.endMinute > a.startMinute).slice(0, 14);

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { phone: body.phone, cityId: city.id, onboardingComplete: true },
      });
      await tx.professionalAvailability.deleteMany({ where: { professionalId: user.professionalProfile!.id } });
      await tx.professionalAvailability.createMany({
        data: availability.map((a) => ({
          professionalId: user.professionalProfile!.id,
          weekday: a.weekday,
          startMinute: a.startMinute,
          endMinute: a.endMinute,
          isEnabled: true,
        })),
      });
      await tx.professionalSkill.deleteMany({ where: { professionalId: user.professionalProfile!.id } });
      await tx.professionalSkill.createMany({
        data: body.skillCategoryIds.map((categoryId) => ({
          professionalId: user.professionalProfile!.id,
          categoryId,
        })),
      });
      await tx.professionalProfile.update({
        where: { id: user.professionalProfile!.id },
        data: {
          headline: body.headline,
          bio: body.bio ?? "",
          experienceYears: body.experienceYears,
          serviceRadiusKm: body.serviceRadiusKm,
          cityId: city.id,
          localityId: locality.id,
          lat: locality.lat,
          lng: locality.lng,
          profileCompletion: 70,
        },
      });
    });

    await audit({
      actorUserId: user.id,
      action: "PROFESSIONAL_ONBOARDING",
      entityType: "professional_profile",
      entityId: user.professionalProfile.id,
      metadata: { skills: body.skillCategoryIds.length },
    });

    return ok({
      success: true,
      redirectTo: "/professional",
      message: "Onboarding saved. Upload verification documents to get verified and appear higher in search.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Document registration after private upload (tempRef from /api/uploads). */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("PROFESSIONAL");
    if (!user || !user.professionalProfile) return forbidden("Only professional accounts can submit documents.");
    const { docType, fileName, tempRef, mimeType } = await req.json();
    if (!["ID_PROOF", "ADDRESS_PROOF", "SKILL_CERT"].includes(docType)) return fail("Unknown document type.");
    const match = /^verification:([0-9a-f-]{36}\.(?:jpg|png|webp|pdf))$/i.exec(String(tempRef));
    if (!match) return fail("Invalid upload reference.");

    const baseDir = path.resolve(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"));
    const doc = await db.professionalDocument.create({
      data: {
        professionalId: user.professionalProfile.id,
        docType,
        fileName: String(fileName ?? "document"),
        storagePath: path.join(baseDir, "verification", match[1]),
        mimeType: String(mimeType ?? "application/octet-stream"),
        status: "PENDING",
      },
    });

    // Submitting documents moves the profile into the verification queue.
    await db.professionalProfile.update({
      where: { id: user.professionalProfile.id },
      data: { verificationStatus: "PENDING" },
    });
    await audit({
      actorUserId: user.id,
      action: "DOCUMENT_SUBMITTED",
      entityType: "professional_document",
      entityId: doc.id,
      metadata: { docType },
    });
    return ok({ success: true, documentId: doc.id }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
