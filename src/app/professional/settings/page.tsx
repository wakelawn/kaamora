import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { ProfessionalSettingsForm } from "./settings-form";

export default async function ProfessionalSettingsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const [cities, skills, availability, documents] = await Promise.all([
    db.city.findMany({ where: { isActive: true }, include: { localities: true } }),
    db.professionalSkill.findMany({ where: { professionalId: profile.id }, select: { categoryId: true } }),
    db.professionalAvailability.findMany({ where: { professionalId: profile.id, isEnabled: true } }),
    db.professionalDocument.findMany({ where: { professionalId: profile.id }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">Profile, skills, working hours and verification documents.</p>
      </div>
      <ProfessionalSettingsForm
        profile={{
          headline: profile.headline,
          bio: profile.bio,
          phone: dash.user.phone,
          cityId: profile.cityId,
          localityId: profile.localityId,
          serviceRadiusKm: profile.serviceRadiusKm,
          experienceYears: profile.experienceYears,
          isOnline: profile.isOnline,
        }}
        skillIds={skills.map((s) => s.categoryId)}
        availability={availability.map((a) => ({ weekday: a.weekday, startMinute: a.startMinute, endMinute: a.endMinute }))}
        cities={cities}
        categories={(await db.serviceCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } })).map((c) => ({ id: c.id, name: c.name }))}
        documents={documents.map((d) => ({ id: d.id, docType: d.docType, status: d.status, createdAt: d.createdAt.toISOString() }))}
      />
    </div>
  );
}
