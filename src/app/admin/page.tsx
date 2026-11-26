import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { AdminCharts } from "./charts";
import Link from "next/link";
import {
  Users, Wrench, ListChecks, ShieldCheck, CreditCard, Scale, Network, Siren, ArrowRight,
} from "lucide-react";
import { ACTIVE_BOOKING_STATUSES } from "@/features/bookings/list";

export default async function AdminOverviewPage() {
  const dash = await getDashboardUser("ADMIN");
  if (!dash) redirect("/login");

  const [
    customers, professionals, pendingVerifications,
    activeBookings, totalBookings, completedBookings,
    payments, openDisputes, communityRequests, urgentRequests,
    bookingsByDay, demandByCategory,
  ] = await Promise.all([
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.user.count({ where: { role: "PROFESSIONAL" } }),
    db.professionalProfile.count({ where: { verificationStatus: "PENDING" } }),
    db.booking.count({ where: { status: { in: ACTIVE_BOOKING_STATUSES } } }),
    db.booking.count(),
    db.booking.count({ where: { status: { in: ["COMPLETED", "PAYMENT_CONFIRMED", "REVIEWED"] } } }),
    db.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
    db.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
    db.communityRequest.count({ where: { status: { in: ["OPEN", "GROUPED", "PROFESSIONAL_ASSIGNED", "QUOTATION_SUBMITTED", "IN_PROGRESS"] } } }),
    db.urgentRequest.count({ where: { status: { in: ["OPEN", "ACCEPTED", "EN_ROUTE", "IN_PROGRESS"] } } }),
    db.booking.findMany({ where: { createdAt: { gte: new Date(Date.now() - 13 * 86400000) } }, select: { createdAt: true } }),
    db.booking.groupBy({ by: ["categoryId"], _count: { id: true } }),
  ]);

  const categories = await db.serviceCategory.findMany({ select: { id: true, name: true } });
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - 13 + i);
    const key = d.toISOString().slice(0, 10);
    return {
      day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      bookings: bookingsByDay.filter((b) => b.createdAt.toISOString().slice(0, 10) === key).length,
    };
  });

  const demand = demandByCategory
    .map((d) => ({ name: catName[d.categoryId] ?? "Other", count: d._count.id }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const cards = [
    { label: "Customers", value: customers, Icon: Users },
    { label: "Professionals", value: professionals, Icon: Wrench },
    { label: "Active bookings", value: activeBookings, Icon: ListChecks },
    { label: "Pending verifications", value: pendingVerifications, Icon: ShieldCheck, href: "/admin/verifications", accent: pendingVerifications > 0 },
    { label: "Demo GMV", value: `₹${payments._sum.amount ?? 0}`, Icon: CreditCard },
    { label: "Open disputes", value: openDisputes, Icon: Scale, href: "/admin/disputes", accent: openDisputes > 0 },
    { label: "Community groups live", value: communityRequests, Icon: Network },
    { label: "Urgent in flight", value: urgentRequests, Icon: Siren },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Marketplace overview</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {totalBookings} bookings total · {completedBookings} completed · {payments._count} payments processed (demo mode)
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className={c.accent ? "border-lime-brand" : undefined}>
            <CardContent className="p-4">
              <c.Icon className={`h-4 w-4 ${c.accent ? "text-olive-forest" : "text-muted-foreground"}`} aria-hidden />
              <p className="mt-2 text-2xl font-bold">{c.value}</p>
              <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{c.label}</p>
              {c.href && (
                <Link href={c.href} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-olive-forest hover:underline">
                  Manage <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminCharts bookingsByDay={days} demandByCategory={demand} />
    </div>
  );
}
