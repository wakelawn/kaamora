import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { CreditCard } from "lucide-react";

export default async function AdminPaymentsPage() {
  const payments = await db.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      payer: { select: { name: true } },
      payee: { select: { name: true } },
      booking: { select: { code: true } },
    },
  });
  const totals = await db.payment.groupBy({ by: ["status", "method"], _sum: { amount: true }, _count: { id: true } });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <CreditCard className="h-5 w-5 text-olive-forest" /> Payments
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          All transactions are recorded with idempotency keys. This build runs in demo mode — Razorpay
          test-mode integration activates with configured API keys.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {totals.map((t) => (
          <Card key={`${t.status}-${t.method}`}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{t.method} · {t.status}</p>
              <p className="mt-1.5 text-xl font-bold">₹{t._sum.amount ?? 0}</p>
              <p className="text-xs text-muted-foreground">{t._count.id} transactions</p>
            </CardContent>
          </Card>
        ))}
        {totals.length === 0 && (
          <Card className="sm:col-span-3"><CardContent className="p-6 text-sm text-muted-foreground">No payments recorded yet.</CardContent></Card>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Booking</th>
                  <th className="p-4 font-medium">Payer</th>
                  <th className="p-4 font-medium">Payee</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Method</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-mono text-xs">{p.booking?.code ?? "—"}</td>
                    <td className="p-4">{p.payer.name}</td>
                    <td className="p-4">{p.payee?.name ?? "—"}</td>
                    <td className="p-4 font-semibold">₹{p.amount}</td>
                    <td className="p-4">{p.isDemo ? "Demo" : p.method}</td>
                    <td className="p-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${p.status === "PAID" ? "bg-lime-tint text-olive-forest" : "bg-muted"}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-muted-foreground">
                      {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={7} className="p-6 text-center text-sm text-muted-foreground">No payments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
