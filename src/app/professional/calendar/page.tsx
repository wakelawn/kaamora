import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarRange, MapPin, Clock } from "lucide-react";
import { StatusBadge } from "@/components/services/status-badge";

export default async function ProfessionalCalendarPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const [scheduled, availability] = await Promise.all([
    db.booking.findMany({
      where: {
        professionalId: profile.id,
        status: { in: ["SCHEDULED", "RESCHEDULED", "PROFESSIONAL_EN_ROUTE", "IN_PROGRESS", "QUOTATION_APPROVED"] },
      },
      orderBy: { scheduledAt: "asc" },
      include: { service: { select: { name: true } }, customer: { select: { name: true } } },
    }),
    db.professionalAvailability.findMany({
      where: { professionalId: profile.id, isEnabled: true },
      orderBy: { weekday: "asc" },
    }),
  ]);

  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Calendar</h2>
        <p className="mt-1 text-sm text-muted-foreground">Upcoming appointments and your weekly working hours.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="upcoming-appointments">
          <h3 id="upcoming-appointments" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Upcoming appointments</h3>
          <div className="mt-3 space-y-3">
            {scheduled.map((b) => (
              <Card key={b.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium">{b.service.name} <span className="text-xs text-muted-foreground">· {b.code}</span></p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {b.addressText}
                    </p>
                    <p className="text-xs text-muted-foreground">Customer: {b.customer.name}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={b.status} />
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
                      <Clock className="h-3 w-3" />
                      {b.scheduledAt
                        ? new Date(b.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                        : "Time not set"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
            {scheduled.length === 0 && (
              <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                Nothing scheduled — appointments appear once quotations are approved and times confirmed.
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="weekly-hours">
          <h3 id="weekly-hours" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Weekly working hours</h3>
          <Card className="mt-3">
            <CardContent className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CalendarRange className="h-4 w-4 text-olive-forest" /> Set in onboarding · editable in Settings
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {availability.map((a) => (
                  <li key={a.id} className="flex items-center justify-between">
                    <span className="font-medium">{WEEKDAYS[a.weekday]}</span>
                    <span className="text-muted-foreground">
                      {String(Math.floor(a.startMinute / 60)).padStart(2, "0")}:{String(a.startMinute % 60).padStart(2, "0")} –{" "}
                      {String(Math.floor(a.endMinute / 60)).padStart(2, "0")}:{String(a.endMinute % 60).padStart(2, "0")}
                    </span>
                  </li>
                ))}
                {availability.length === 0 && <li className="text-sm text-muted-foreground">No hours published yet.</li>}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
