import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { SettingsForm } from "./settings-form";

export default async function CustomerSettingsPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const [addresses, cities] = await Promise.all([
    db.customerAddress.findMany({ where: { userId: dash.user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
    db.city.findMany({ where: { isActive: true }, include: { localities: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your profile details, phone number and saved addresses.</p>
      </div>
      <SettingsForm
        user={{
          name: dash.user.name,
          email: dash.user.email,
          phone: dash.user.phone,
          cityId: dash.user.cityId,
        }}
        addresses={addresses}
        cities={cities}
      />
    </div>
  );
}
