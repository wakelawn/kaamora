"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ThumbsUp, ThumbsDown, FileText, Bike, PlayCircle, Camera, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Professional-side booking actions, driven entirely through the server-side
 * state machine: ACCEPTED / REJECTED / QUOTATION_SUBMITTED / SCHEDULED /
 * RESCHEDULED / EN_ROUTE / IN_PROGRESS / COMPLETED.
 */
export function ProfessionalJobActions({
  bookingId,
  status,
  code,
}: {
  bookingId: string;
  status: string;
  code: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "quotation" | "complete" | "reschedule">(null);

  // quotation form
  const [labourDesc, setLabourDesc] = useState("Service labour");
  const [labourQty, setLabourQty] = useState(1);
  const [labourPrice, setLabourPrice] = useState(300);
  const [materialDesc, setMaterialDesc] = useState("");
  const [materialQty, setMaterialQty] = useState(1);
  const [materialPrice, setMaterialPrice] = useState(0);
  const [quoteNote, setQuoteNote] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [newSlot, setNewSlot] = useState("");

  async function transition(body: Record<string, unknown>, key: string) {
    setBusy(key);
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
      router.refresh();
      return true;
    } finally {
      setBusy(null);
    }
  }

  async function submitQuotation() {
    const items = [
      { kind: "LABOUR" as const, description: labourDesc, qty: Number(labourQty), unitPrice: Number(labourPrice) },
      ...(materialDesc && Number(materialPrice) > 0
        ? [{ kind: "MATERIAL" as const, description: materialDesc, qty: Number(materialQty), unitPrice: Number(materialPrice) }]
        : []),
    ];
    setBusy("quote");
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/quotation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, note: quoteNote || undefined }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Could not submit the quotation.");
      return;
    }
    setDialog(null);
    router.refresh();
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", "booking-photo");
    const res = await fetch("/api/uploads", { method: "POST", body: form });
    const data = await res.json();
    setUploading(false);
    if (res.ok && data.url) setPhotoUrl(data.url);
    else setError(data.error ?? "Upload failed.");
  }

  const showAccept = status === "REQUESTED";
  const showQuote = status === "ACCEPTED";
  const showRoute = status === "SCHEDULED";
  const showStart = status === "PROFESSIONAL_EN_ROUTE";
  const showComplete = status === "IN_PROGRESS";
  const showReschedule = status === "SCHEDULED" || status === "RESCHEDULED";

  if (["CANCELLED", "REJECTED", "DISPUTED"].includes(status)) return null;

  return (
    <div className="space-y-3">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="flex flex-wrap gap-2">
        {showAccept && (
          <>
            <Button size="sm" onClick={() => transition({ to: "ACCEPTED" }, "accept")} disabled={busy !== null}>
              {busy === "accept" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <ThumbsUp className="mr-1.5 h-3.5 w-3.5" />} Accept job
            </Button>
            <Button size="sm" variant="outline" onClick={() => transition({ to: "REJECTED" }, "reject")} disabled={busy !== null}>
              <ThumbsDown className="mr-1.5 h-3.5 w-3.5" /> Decline
            </Button>
          </>
        )}
        {showQuote && (
          <Button size="sm" onClick={() => setDialog("quotation")} disabled={busy !== null}>
            <FileText className="mr-1.5 h-3.5 w-3.5" /> Submit quotation
          </Button>
        )}
        {showRoute && (
          <Button size="sm" onClick={() => transition({ to: "PROFESSIONAL_EN_ROUTE" }, "route")} disabled={busy !== null}>
            <Bike className="mr-1.5 h-3.5 w-3.5" /> Start — en route
          </Button>
        )}
        {showReschedule && (
          <Button size="sm" variant="outline" onClick={() => setDialog("reschedule")} disabled={busy !== null}>
            <CalendarClock className="mr-1.5 h-3.5 w-3.5" /> Reschedule
          </Button>
        )}
        {showStart && (
          <Button size="sm" onClick={() => transition({ to: "IN_PROGRESS" }, "start")} disabled={busy !== null}>
            <PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Begin work
          </Button>
        )}
        {showComplete && (
          <Button size="sm" onClick={() => setDialog("complete")} disabled={busy !== null}>
            <Camera className="mr-1.5 h-3.5 w-3.5" /> Mark completed
          </Button>
        )}
      </div>

      {/* Quotation dialog */}
      <Dialog open={dialog === "quotation"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Quotation — {code}</DialogTitle>
            <DialogDescription>
              Line-by-line labour and materials. The customer approves before work begins — totals are computed server-side.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Labour</p>
            <div className="grid grid-cols-[1fr_auto_auto] gap-2">
              <Input value={labourDesc} onChange={(e) => setLabourDesc(e.target.value)} aria-label="Labour description" />
              <Input type="number" min={0.5} step={0.5} value={labourQty} onChange={(e) => setLabourQty(Number(e.target.value))} className="w-20" aria-label="Quantity" />
              <Input type="number" min={0} value={labourPrice} onChange={(e) => setLabourPrice(Number(e.target.value))} className="w-28" aria-label="Unit price ₹" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Materials (optional)</p>
            <div className="grid grid-cols-[1fr_auto_auto] gap-2">
              <Input value={materialDesc} onChange={(e) => setMaterialDesc(e.target.value)} placeholder="Material description" aria-label="Material description" />
              <Input type="number" min={0.5} step={0.5} value={materialQty} onChange={(e) => setMaterialQty(Number(e.target.value))} className="w-20" aria-label="Material quantity" />
              <Input type="number" min={0} value={materialPrice} onChange={(e) => setMaterialPrice(Number(e.target.value))} className="w-28" aria-label="Material unit price ₹" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qnote">Note to customer (optional)</Label>
              <Textarea id="qnote" rows={2} value={quoteNote} onChange={(e) => setQuoteNote(e.target.value)} placeholder="e.g. Includes replacement cartridge; final on opening." />
            </div>
            <p className="rounded-lg bg-muted/60 p-2.5 text-sm">
              Total: <span className="font-semibold">₹{labourQty * labourPrice + (materialDesc && materialPrice > 0 ? materialQty * materialPrice : 0)}</span>
            </p>
            <Button className="w-full" onClick={submitQuotation} disabled={busy !== null}>
              {busy === "quote" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send quotation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Complete dialog */}
      <Dialog open={dialog === "complete"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark job completed — {code}</DialogTitle>
            <DialogDescription>Attach a completion photo so the customer can verify the work.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {photoUrl && <p className="rounded-lg bg-lime-tint p-2.5 text-xs text-olive-forest">Photo attached ✓</p>}
            <Label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-3 text-sm">
              <Camera className="h-4 w-4 text-olive-forest" />
              {uploading ? "Uploading…" : "Choose completion photo (JPG/PNG, ≤5 MB)"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
            </Label>
            <Button
              className="w-full"
              disabled={busy !== null || uploading}
              onClick={() => transition({ to: "COMPLETED", photosJson: photoUrl ? [photoUrl] : undefined }, "complete")}
            >
              {busy === "complete" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirm completion
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog open={dialog === "reschedule"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule — {code}</DialogTitle>
            <DialogDescription>Propose a new appointment time to the customer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input type="datetime-local" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} aria-label="New appointment time" />
            <Button
              className="w-full"
              disabled={busy !== null || !newSlot}
              onClick={() => transition({ to: "RESCHEDULED", scheduledAt: newSlot }, "reschedule")}
            >
              Propose new time
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
