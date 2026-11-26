import Link from "next/link";
import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/services/status-badge";
import { ArrowRight, MapPin } from "lucide-react";

export default async function CustomerBookingsPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const bookings = await db.booking.findMany({
    where: { customerId: dash.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      service: { select: { name: true } },
      professional: { include: { user: { select: { name: true } } } },
    },
  });

  const active = bookings.filter((b) =>
    ["REQUESTED", "ACCEPTED", "QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "SCHEDULED", "RESCHEDULED", "PROFESSIONAL_EN_ROUTE", "IN_PROGRESS"].includes(b.status)
  );
  const closed = bookings.filter((b) => !active.includes(b));

  return (
    <div className="space-y-8">
      <section aria-labelledby="active-heading">
        <h2 id="active-heading" className="text-lg font-semibold tracking-tight">Active bookings</h2>
        <div className="mt-3 space-y-3">
          {active.map((b) => (
            <Link key={b.id} href={`/customer/bookings/${b.id}`} className="block">
              <Card className="transition-colors hover:border-lime-brand">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{b.service.name}</p>
                      <span className="text-xs text-muted-foreground">· {b.code}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {b.addressText}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {b.professional ? `Professional: ${b.professional.user.name}` : "Awaiting a professional to accept"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={b.status} />
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          {active.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No active bookings right now.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-lg font-semibold tracking-tight">History</h2>
        <div className="mt-3 space-y-3">
          {closed.map((b) => (
            <Link key={b.id} href={`/customer/bookings/${b.id}`} className="block">
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {b.service.name} <span className="text-xs text-muted-foreground">· {b.code}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      {b.cancellationReason ? ` · ${b.cancellationReason}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </CardContent>
              </Card>
            </Link>
          ))}
          {closed.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Completed and cancelled bookings will appear here.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
