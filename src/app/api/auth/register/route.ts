import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/schemas/auth";
import { ok, fail, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { ROLES, type Role } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    if (!rateLimit(`register:${clientIp(req)}`, 10, 60_000)) {
      return fail("Too many attempts. Please wait a minute and try again.", 429);
    }
    const body = registerSchema.parse(await req.json());

    // Admin accounts can never be self-assigned — they are provisioned by seed / existing admins.
    const email = body.email.toLowerCase().trim();
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return fail("An account with this email already exists. Try signing in.", 409);

    const user = await db.user.create({
      data: {
        email,
        passwordHash: await hashPassword(body.password),
        role: ROLES[body.role],
        name: body.name.trim(),
        phone: body.phone.trim(),
        onboardingComplete: body.role === "CUSTOMER",
        ...(body.role === "PROFESSIONAL" && {
          professionalProfile: { create: { passportCode: `kaamora-${crypto.randomUUID().slice(0, 8)}` } },
        }),
      },
    });

    await setSessionCookie({ sub: user.id, role: user.role as Role, email: user.email, name: user.name });

    const redirectTo = user.role === "PROFESSIONAL" ? "/onboarding/professional" : "/customer";
    return ok({ user: { id: user.id, name: user.name, role: user.role }, redirectTo }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
