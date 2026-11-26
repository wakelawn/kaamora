import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/services/status-badge";
import { ProfessionalJobActions } from "@/features/professionals/job-actions";
import { FolderOpen, MapPin } from "lucide-react";
import Link from "next/link";

export default async function ProfessionalMyJobsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const bookings = await db.booking.findMany({
    where: { professionalId: profile.id },
    orderBy: { updatedAt: "desc" },
    include: { service: { select: { name: true } }, customer: { select: { name: true } } },
  });

  const active = bookings.filter((b) =>
    ["ACCEPTED", "QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "SCHEDULED", "RESCHEDULED", "PROFESSIONAL_EN_ROUTE", "IN_PROGRESS"].includes(b.status)
  );
  const closed = bookings.filter((b) => !active.includes(b));

  return (
    <div className="space-y-8">
      <section aria-labelledby="active-jobs">
        <h2 id="active-jobs" className="text-lg font-semibold tracking-tight">Active jobs</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {active.map((b) => (
            <Card key={b.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{b.service.name} <span className="text-xs text-muted-foreground">· {b.code}</span></p>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Customer: {b.customer.name}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {b.addressText}
                </p>
                {b.scheduledAt && (
                  <p className="text-xs text-muted-foreground">
                    Appointment: {new Date(b.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                )}
                <div className="mt-4">
                  <ProfessionalJobActions bookingId={b.id} status={b.status} code={b.code} />
                </div>
              </CardContent>
            </Card>
          ))}
          {active.length === 0 && (
            <Card className="md:col-span-2">
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <FolderOpen className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">No active jobs. Accept requests from the Available Jobs board.</p>
                <Link href="/professional/jobs" className="text-sm font-semibold text-olive-forest underline">Open jobs board</Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <section aria-labelledby="job-history">
        <h2 id="job-history" className="text-lg font-semibold tracking-tight">History</h2>
        <div className="mt-3 space-y-2">
          {closed.map((b) => (
            <Card key={b.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-medium">{b.service.name} <span className="text-xs text-muted-foreground">· {b.code}</span></p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    {b.cancellationReason ? ` · ${b.cancellationReason}` : ""}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </CardContent>
            </Card>
          ))}
          {closed.length === 0 && <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">No history yet.</p>}
        </div>
      </section>
    </div>
  );
}
