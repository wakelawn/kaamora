import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { DisputeActions } from "../admin-actions";
import { Scale } from "lucide-react";

export default async function AdminDisputesPage() {
  const disputes = await db.dispute.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      raisedBy: { select: { name: true, email: true } },
      booking: { select: { code: true, status: true, service: { select: { name: true } } } },
      communityRequest: { select: { code: true, title: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Scale className="h-5 w-5 text-olive-forest" /> Disputes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Arbitrate with an audit-logged decision. Resolving can resume the booking (IN_PROGRESS) or cancel it.
        </p>
      </div>

      <div className="space-y-4">
        {disputes.map((d) => (
          <Card key={d.id}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {d.booking ? `${d.booking.service.name} (${d.booking.code})` : d.communityRequest?.title ?? "Dispute"}
                </p>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{d.status}</span>
              </div>
              <p className="mt-2 rounded-lg bg-muted/60 p-3 text-sm leading-relaxed">{d.reason}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Raised by {d.raisedBy.name} · {new Date(d.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </p>
              {d.status !== "RESOLVED" && d.status !== "REJECTED" && (
                <div className="mt-4">
                  <DisputeActions disputeId={d.id} bookingStatus={d.booking?.status} />
                </div>
              )}
              {d.resolution && (
                <p className="mt-3 rounded-lg border border-lime-brand/50 bg-lime-tint p-3 text-xs text-olive-forest">
                  Resolution: {d.resolution}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
        {disputes.length === 0 && (
          <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No disputes — the marketplace is healthy.</CardContent></Card>
        )}
      </div>
    </div>
  );
}
