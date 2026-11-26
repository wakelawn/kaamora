"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Handshake, FileText, PlayCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function CommunityProActions({
  requestId,
  status,
  participants,
}: {
  requestId: string;
  status: string;
  participants: Array<{ userId: string; name: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [shares, setShares] = useState<Record<string, string>>(
    Object.fromEntries(participants.map((p) => [p.userId, ""]))
  );
  const [labour, setLabour] = useState("");
  const [labourPrice, setLabourPrice] = useState("");
  const [note, setNote] = useState("");

  async function act(body: object, key: string) {
    setBusy(key);
    setError(null);
    const res = await fetch(`/api/community/${requestId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return false;
    }
    router.refresh();
    return true;
  }

  const perHousehold = participants.length
    ? (Number(labourPrice) || 0) / participants.length
    : 0;

  return (
    <div className="space-y-2">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="flex flex-wrap gap-2">
        {status === "GROUPED" && (
          <Button size="sm" onClick={() => act({ action: "ASSIGN" }, "assign")} disabled={busy !== null}>
            {busy === "assign" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Handshake className="mr-1.5 h-3.5 w-3.5" />} Take this group job
          </Button>
        )}
        {status === "PROFESSIONAL_ASSIGNED" && (
          <Button size="sm" onClick={() => setQuoteOpen(true)} disabled={busy !== null}>
            <FileText className="mr-1.5 h-3.5 w-3.5" /> Submit group quotation
          </Button>
        )}
        {status === "IN_PROGRESS" && (
          <Button size="sm" onClick={() => act({ action: "COMPLETE" }, "complete")} disabled={busy !== null}>
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Mark group completed
          </Button>
        )}
        {status === "QUOTATION_SUBMITTED" && (
          <Button size="sm" variant="outline" onClick={() => act({ action: "START" }, "start")} disabled={busy !== null}>
            <PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Start once approved
          </Button>
        )}
      </div>

      <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Group quotation</DialogTitle>
            <DialogDescription>
              Give a single quotation and set each household&apos;s share — shares must add up to the total.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input value={labour} onChange={(e) => setLabour(e.target.value)} placeholder="e.g. Tank cleaning — group of 6" aria-label="Work description" />
              <Input type="number" min={0} value={labourPrice} onChange={(e) => setLabourPrice(e.target.value)} className="w-32" aria-label="Group total ₹" />
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Per household — auto-split ₹{(Number(labourPrice) || 0).toFixed(0)} ÷ {participants.length} = ₹{perHousehold.toFixed(0)}
              </p>
              <div className="mt-2 space-y-2">
                {participants.map((p) => (
                  <div key={p.userId} className="flex items-center gap-2">
                    <Label className="w-36 truncate text-sm">{p.name}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={shares[p.userId] ?? perHousehold.toFixed(0)}
                      onChange={(e) => setShares((s) => ({ ...s, [p.userId]: e.target.value }))}
                      aria-label={`Share for ${p.name}`}
                    />
                  </div>
                ))}
              </div>
            </div>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the group (optional)" />
            <Button
              className="w-full"
              disabled={busy !== null}
              onClick={async () => {
                setBusy("quote");
                setError(null);
                const res = await fetch(`/api/community/${requestId}`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "SUBMIT_QUOTATION",
                    items: [{ kind: "LABOUR", description: labour || "Group service", qty: 1, unitPrice: Number(labourPrice) || 0 }],
                    shares: participants.map((p) => ({ userId: p.userId, shareAmount: Number(shares[p.userId] ?? perHousehold.toFixed(0)) })),
                    note: note || undefined,
                  }),
                });
                const data = await res.json();
                setBusy(null);
                if (!res.ok) {
                  setError(data.error ?? "Could not submit the group quotation.");
                  return;
                }
                setQuoteOpen(false);
                router.refresh();
              }}
            >
              {busy === "quote" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send group quotation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
