import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Wallet } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/services/status-badge";

export default async function CustomerPaymentsPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const payments = await db.payment.findMany({
    where: { payerId: dash.user.id },
    orderBy: { createdAt: "desc" },
    include: { booking: { include: { service: { select: { name: true } } } } },
  });

  const totalPaid = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Payments</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every payment is tied to a booking with an approved quotation. This build runs in demo mode — no
          real money is processed.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total paid</p>
            <p className="mt-2 text-2xl font-bold">₹{totalPaid}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Transactions</p>
            <p className="mt-2 text-2xl font-bold">{payments.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mode</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold">
              <Wallet className="h-5 w-5 text-olive-forest" /> Demo
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-4 font-medium">Booking</th>
                <th className="p-4 font-medium">Service</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Method</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium">
                    <Link href={`/customer/bookings/${p.bookingId}`} className="hover:underline">
                      {p.booking?.code ?? "—"}
                    </Link>
                  </td>
                  <td className="p-4">{p.booking?.service.name ?? "—"}</td>
                  <td className="p-4 font-semibold">₹{p.amount}</td>
                  <td className="p-4">{p.isDemo ? "Demo" : p.method}</td>
                  <td className="p-4"><StatusBadge status={p.status === "PAID" ? "PAYMENT_CONFIRMED" : p.status} /></td>
                  <td className="p-4 text-muted-foreground">
                    {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-muted-foreground">
                    No payments yet — payments appear after you confirm a completed job.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
