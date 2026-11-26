import { redirect } from "next/navigation";
import { getDashboardUser } from "@/features/dashboards/user";
import { DashboardShell } from "@/components/dashboards/shell";
import { PROFESSIONAL_NAV } from "@/components/dashboards/nav-config";

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login?next=/professional");
  if (!dash.user.onboardingComplete) redirect("/onboarding/professional");

  return (
    <DashboardShell
      items={PROFESSIONAL_NAV}
      title="Professional"
      user={{
        name: dash.user.name,
        email: dash.user.email,
        role: dash.user.role,
        unread: dash.unread,
      }}
    >
      {children}
    </DashboardShell>
  );
}
