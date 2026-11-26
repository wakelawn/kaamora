import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import Link from "next/link";

export default async function ProfessionalQuotationsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");

  const quotations = await db.quotation.findMany({
    where: { professionalId: dash.user.professionalProfile!.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      booking: { select: { code: true, status: true, service: { select: { name: true } } } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Quotations</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every quotation you&apos;ve sent and its current state.</p>
      </div>

      <div className="space-y-3">
        {quotations.map((q) => (
          <Card key={q.id}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {q.booking ? (
                    <Link href="/professional/my-jobs" className="hover:underline">
                      {q.booking.service.name} <span className="text-xs text-muted-foreground">· {q.booking.code}</span>
                    </Link>
                  ) : (
                    "Community group quotation"
                  )}
                </p>
                <Badge
                  variant="outline"
                  className={q.status === "APPROVED" ? "border-lime-brand text-olive-forest" : q.status === "REJECTED" ? "border-destructive/40 text-destructive" : "border-amber-300 text-amber-800"}
                >
                  {q.status}
                </Badge>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {q.items.map((it) => (
                  <li key={it.id} className="flex justify-between">
                    <span>{it.description} <span className="text-xs">({it.kind.toLowerCase()} × {it.qty})</span></span>
                    <span>₹{it.lineTotal}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-border pt-3 text-sm font-semibold">
                <span>Total</span>
                <span className="text-olive-forest">₹{q.total}</span>
              </div>
            </CardContent>
          </Card>
        ))}
        {quotations.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
              <FileText className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No quotations yet — accept a job and submit your first quote.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
