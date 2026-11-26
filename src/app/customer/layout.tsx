import { redirect } from "next/navigation";
import { getDashboardUser } from "@/features/dashboards/user";
import { DashboardShell } from "@/components/dashboards/shell";
import { CUSTOMER_NAV, MOBILE_BOTTOM_NAV } from "@/components/dashboards/nav-config";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login?next=/customer");

  return (
    <DashboardShell
      items={CUSTOMER_NAV}
      bottomNav={MOBILE_BOTTOM_NAV}
      title="Customer"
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
