import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/schemas/auth";
import { ok, fail, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { ROLES, type Role } from "@/lib/constants";

const HOME_BY_ROLE: Record<Role, string> = {
  CUSTOMER: "/customer",
  PROFESSIONAL: "/professional",
  ADMIN: "/admin",
};

export async function POST(req: NextRequest) {
  try {
    if (!rateLimit(`login:${clientIp(req)}`, 12, 60_000)) {
      return fail("Too many sign-in attempts. Please wait a minute and try again.", 429);
    }
    const body = loginSchema.parse(await req.json());
    const email = body.email.toLowerCase().trim();

    const user = await db.user.findUnique({
      where: { email },
      include: { professionalProfile: true },
    });
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return fail("Incorrect email or password.", 401);
    }
    if (!user.isActive || user.suspendedAt) {
      return fail("This account has been suspended. Contact KAAMORA support.", 403);
    }

    await setSessionCookie({ sub: user.id, role: user.role as Role, email: user.email, name: user.name });

    const redirectTo =
      user.role === "PROFESSIONAL" && !user.onboardingComplete
        ? "/onboarding/professional"
        : HOME_BY_ROLE[user.role as Role] ?? "/";
    return ok({ user: { id: user.id, name: user.name, role: user.role }, redirectTo });
  } catch (err) {
    return handleRouteError(err);
  }
}
