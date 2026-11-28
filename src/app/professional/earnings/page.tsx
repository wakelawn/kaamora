import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Coins } from "lucide-react";

export default async function ProfessionalEarningsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");

  const [payments, monthAgg, totalAgg] = await Promise.all([
    db.payment.findMany({
      where: { payeeId: dash.user.id, status: "PAID" },
      orderBy: { createdAt: "desc" },
      include: { booking: { select: { code: true, service: { select: { name: true } } } } },
    }),
    db.payment.aggregate({
      where: {
        payeeId: dash.user.id,
        status: "PAID",
        createdAt: { gte: new Date(new Date().setDate(1)) },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({ where: { payeeId: dash.user.id, status: "PAID" }, _sum: { amount: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Earnings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Confirmed payments only — a payment lands here after the customer verifies and pays for a completed job.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">This month</p>
            <p className="mt-2 text-2xl font-bold">₹{monthAgg._sum.amount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total confirmed</p>
            <p className="mt-2 text-2xl font-bold">₹{totalAgg._sum.amount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Transactions</p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-bold">
              <Coins className="h-5 w-5 text-lime-brand" /> {payments.length}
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
                <th className="p-4 font-medium">Mode</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium">{p.booking?.code ?? "—"}</td>
                  <td className="p-4">{p.booking?.service.name ?? "Community group"}</td>
                  <td className="p-4 font-semibold">₹{p.amount}</td>
                  <td className="p-4">{p.isDemo ? "Simulated" : p.method}</td>
                  <td className="p-4 text-muted-foreground">
                    {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm text-muted-foreground">
                    No confirmed earnings yet — complete jobs and get paid to see records here.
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
