import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SuspendButton } from "../admin-actions";

export default async function AdminCustomersPage() {
  const customers = await db.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    include: {
      city: { select: { name: true } },
      _count: { select: { customerBookings: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Customers</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {customers.length} customer accounts. Suspension is immediate (middleware + session checks) and audit-logged.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Name</th>
                  <th className="p-4 font-medium">Contact</th>
                  <th className="p-4 font-medium">City</th>
                  <th className="p-4 font-medium">Bookings</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-4 font-medium">{c.name}</td>
                    <td className="p-4 text-muted-foreground">{c.email}<br />{c.phone}</td>
                    <td className="p-4">{c.city?.name ?? "—"}</td>
                    <td className="p-4">{c._count.customerBookings}</td>
                    <td className="p-4">
                      <Badge variant="outline" className={c.isActive ? "border-lime-brand text-olive-forest" : "border-destructive/40 text-destructive"}>
                        {c.isActive ? "Active" : "Suspended"}
                      </Badge>
                    </td>
                    <td className="p-4 text-right"><SuspendButton userId={c.id} isActive={c.isActive} /></td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">No customers yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
