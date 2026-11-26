import { db } from "@/lib/db";
import { CategoryManager } from "../catalog-manager";

export default async function AdminCategoriesPage() {
  const categories = await db.serviceCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { services: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Service Categories</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The catalogue powering search, AI triage and bookings. Changes apply instantly across the platform.
        </p>
      </div>
      <CategoryManager
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          basePriceFrom: c.basePriceFrom,
          isActive: c.isActive,
          serviceCount: c._count.services,
        }))}
      />
    </div>
  );
}
