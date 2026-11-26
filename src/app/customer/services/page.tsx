import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { BookingLauncher } from "@/components/booking/booking-launcher";
import { CategoryIcon } from "@/lib/category-icons";

export default async function CustomerServicesPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const categories = await db.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { services: { where: { isActive: true }, orderBy: { name: "asc" } } },
  });

  const bookable = categories.flatMap((c) =>
    c.services.map((s) => ({
      id: s.id, name: s.name, slug: s.slug, basePriceFrom: s.basePriceFrom,
      categoryName: c.name, categorySlug: c.slug, categoryId: c.id,
    }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Find Services</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse the catalogue and book in one flow. Prices are indicative starting points — you approve the
          actual quotation before any work begins.
        </p>
      </div>

      <BookingLauncher services={bookable} />

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-deep">
                  <CategoryIcon icon={c.icon} className="h-5 w-5 text-lime-brand" />
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold">{c.name}</h3>
                  <p className="text-xs text-muted-foreground">from ₹{c.basePriceFrom}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {c.services.map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-sm">
                    <span>{s.name}</span>
                    <span className="text-xs text-muted-foreground">₹{s.basePriceFrom} · {s.durationMinutes}m</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
