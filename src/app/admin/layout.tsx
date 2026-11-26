import { redirect } from "next/navigation";
import { getDashboardUser } from "@/features/dashboards/user";
import { DashboardShell } from "@/components/dashboards/shell";
import { ADMIN_NAV } from "@/components/dashboards/nav-config";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const dash = await getDashboardUser("ADMIN");
  if (!dash) redirect("/login?next=/admin");

  return (
    <DashboardShell
      items={ADMIN_NAV}
      title="Operations"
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
