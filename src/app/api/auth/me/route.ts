import { getActiveUser } from "@/lib/auth";
import { ok, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return ok({ user: null });
    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
        onboardingComplete: user.onboardingComplete,
        city: user.city ? { id: user.city.id, name: user.city.name } : null,
        professionalProfile: user.professionalProfile
          ? {
              id: user.professionalProfile.id,
              verificationStatus: user.professionalProfile.verificationStatus,
              isOnline: user.professionalProfile.isOnline,
              passportCode: user.professionalProfile.passportCode,
              profileCompletion: user.professionalProfile.profileCompletion,
            }
          : null,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
