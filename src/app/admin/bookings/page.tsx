import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/services/status-badge";

export default async function AdminBookingsPage() {
  const bookings = await db.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      service: { select: { name: true } },
      customer: { select: { name: true } },
      professional: { include: { user: { select: { name: true } } } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Bookings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Latest 60 bookings across all kinds (standard, FixNow, community). State transitions are
          enforced server-side; admins arbitrate disputes from the Disputes console.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Code</th>
                  <th className="p-4 font-medium">Service</th>
                  <th className="p-4 font-medium">Customer</th>
                  <th className="p-4 font-medium">Professional</th>
                  <th className="p-4 font-medium">Kind</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-4 font-mono text-xs">{b.code}</td>
                    <td className="p-4">{b.service.name}</td>
                    <td className="p-4">{b.customer.name}</td>
                    <td className="p-4">{b.professional?.user.name ?? "—"}</td>
                    <td className="p-4 text-xs">{b.kind}</td>
                    <td className="p-4"><StatusBadge status={b.status} /></td>
                    <td className="p-4 text-xs text-muted-foreground">
                      {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
