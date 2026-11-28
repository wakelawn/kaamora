"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CalendarClock, XCircle, CreditCard, Star, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Quotation = { id: string; total: number; labourTotal: number; materialTotal: number; status: string; note: string | null };

/**
 * Customer-side actions mapped to the booking state machine:
 * cancel (REQUESTED…SCHEDULED), schedule (after approval), pay (after COMPLETED),
 * review (after PAYMENT_CONFIRMED), dispute (IN_PROGRESS/COMPLETED).
 */
export function CustomerBookingActions({
  bookingId,
  code,
  status,
  latestQuotation,
}: {
  bookingId: string;
  code: string;
  status: string;
  latestQuotation: Quotation | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "schedule" | "pay" | "review" | "cancel" | "dispute">(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");

  async function post(body: object, action: string) {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return false;
      }
      setDialog(null);
      router.refresh();
      return true;
    } finally {
      setBusy(null);
    }
  }

  async function payDemo() {
    setBusy("pay");
    setError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Payment failed.");
        return;
      }
      await post({ to: "PAYMENT_CONFIRMED" }, "confirm");
      setDialog(null);
    } finally {
      setBusy(null);
    }
  }

  async function decideQuotation(decision: "APPROVED" | "REJECTED") {
    if (!latestQuotation) return;
    setBusy(decision);
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/quotation`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quotationId: latestQuotation.id, decision }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not update the quotation.");
    } else {
      router.refresh();
    }
    setBusy(null);
  }

  const canCancel = ["REQUESTED", "ACCEPTED", "QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "SCHEDULED", "RESCHEDULED"].includes(status);
  const canSchedule = status === "QUOTATION_APPROVED" || status === "RESCHEDULED";
  const canDispute = ["IN_PROGRESS", "COMPLETED"].includes(status);
  const canPay = status === "COMPLETED";
  const canReview = status === "PAYMENT_CONFIRMED";
  const pendingQuotation = latestQuotation && latestQuotation.status === "SUBMITTED";

  if (["CANCELLED", "REJECTED", "DISPUTED", "REVIEWED"].includes(status)) return null;

  return (
    <div className="space-y-3">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {pendingQuotation && (
        <div className="rounded-xl border border-lime-brand bg-lime-tint p-4">
          <p className="text-sm font-semibold">Quotation awaiting your approval — ₹{latestQuotation.total}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Labour ₹{latestQuotation.labourTotal} · Materials ₹{latestQuotation.materialTotal}
            {latestQuotation.note ? ` — ${latestQuotation.note}` : ""}
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => decideQuotation("APPROVED")} disabled={busy !== null}>
              {busy === "APPROVED" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} Approve
            </Button>
            <Button size="sm" variant="outline" onClick={() => decideQuotation("REJECTED")} disabled={busy !== null}>
              Reject
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canSchedule && (
          <Button size="sm" onClick={() => setDialog("schedule")}>
            <CalendarClock className="mr-1.5 h-3.5 w-3.5" /> Schedule visit
          </Button>
        )}
        {canPay && (
          <Button size="sm" onClick={() => setDialog("pay")}>
            <CreditCard className="mr-1.5 h-3.5 w-3.5" /> Pay ₹{latestQuotation?.total ?? ""} &amp; confirm
          </Button>
        )}
        {canReview && (
          <Button size="sm" onClick={() => setDialog("review")}>
            <Star className="mr-1.5 h-3.5 w-3.5" /> Rate this service
          </Button>
        )}
        {canDispute && (
          <Button size="sm" variant="outline" onClick={() => setDialog("dispute")}>
            <AlertTriangle className="mr-1.5 h-3.5 w-3.5" /> Raise dispute
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDialog("cancel")}>
            <XCircle className="mr-1.5 h-3.5 w-3.5" /> Cancel booking
          </Button>
        )}
      </div>

      {/* Schedule */}
      <Dialog open={dialog === "schedule"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule the visit — {code}</DialogTitle>
            <DialogDescription>Propose a date and time that works for you. The professional can reschedule from their side.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="sched">Visit date &amp; time</Label>
              <Input id="sched" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            </div>
            <Button
              className="w-full"
              disabled={busy !== null || !scheduledAt}
              onClick={() => post({ to: status === "RESCHEDULED" ? "SCHEDULED" : "SCHEDULED", scheduledAt }, "schedule")}
            >
              {busy === "schedule" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirm schedule
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pay (demo) */}
      <Dialog open={dialog === "pay"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm payment — ₹{latestQuotation?.total}</DialogTitle>
            <DialogDescription>
              Confirm payment for this booking. When Razorpay keys are not configured, a simulated
              settlement is recorded; the booking only completes after payment verification.
            </DialogDescription>
          </DialogHeader>
          <Button className="w-full" onClick={payDemo} disabled={busy !== null}>
            {busy === "pay" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Pay now
          </Button>
        </DialogContent>
      </Dialog>

      {/* Review */}
      <Dialog open={dialog === "review"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate this service — {code}</DialogTitle>
            <DialogDescription>Your review builds the professional&apos;s KAAMORA reputation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-1.5" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  onClick={() => setRating(n)}
                  className={cn(
                    "h-10 w-10 rounded-full border text-lg font-semibold transition-colors",
                    n <= rating ? "border-lime-brand bg-lime-tint text-lime-brand" : "border-border bg-card text-muted-foreground"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How did it go?" />
            <Button
              className="w-full"
              disabled={busy !== null}
              onClick={async () => {
                const okRes = await fetch(`/api/bookings/${bookingId}/review`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ rating, comment }),
                });
                const data = await okRes.json();
                if (!okRes.ok) {
                  setError(data.error ?? "Could not submit the review.");
                  setDialog(null);
                  return;
                }
                await post({ to: "REVIEWED" }, "review");
              }}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" /> Submit review
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cancel */}
      <Dialog open={dialog === "cancel"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel booking {code}?</DialogTitle>
            <DialogDescription>This cannot be undone. The professional will be notified.</DialogDescription>
          </DialogHeader>
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" />
          <Button
            variant="destructive"
            className="w-full"
            disabled={busy !== null}
            onClick={() => post({ to: "CANCELLED", note: reason }, "cancel")}
          >
            {busy === "cancel" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirm cancellation
          </Button>
        </DialogContent>
      </Dialog>

      {/* Dispute */}
      <Dialog open={dialog === "dispute"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Raise a dispute — {code}</DialogTitle>
            <DialogDescription>
              KAAMORA operations will review the booking record and mediate. The booking pauses at DISPUTED.
            </DialogDescription>
          </DialogHeader>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe the issue" />
          <Button
            variant="destructive"
            className="w-full"
            disabled={busy !== null || reason.trim().length < 10}
            onClick={async () => {
              setBusy("dispute");
              const res = await fetch("/api/disputes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ bookingId, reason }),
              });
              const data = await res.json();
              setBusy(null);
              if (!res.ok) {
                setError(data.error ?? "Could not raise the dispute.");
                return;
              }
              await post({ to: "DISPUTED", note: reason }, "dispute");
            }}
          >
            Submit dispute
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
