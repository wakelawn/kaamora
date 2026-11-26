"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2, XCircle, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function VerificationActions({
  professionalId,
  documents,
  status,
}: {
  professionalId: string;
  documents: Array<{ id: string; docType: string; fileName: string; status: string }>;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "decision">(null);
  const [decision, setDecision] = useState<"VERIFIED" | "REJECTED">("VERIFIED");
  const [note, setNote] = useState("");

  async function submit() {
    setBusy("submit");
    setError(null);
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ professionalId, decision, note: note || undefined }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return;
    }
    setDialog(null);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {documents.length > 0 && (
        <div className="rounded-lg border border-border p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Submitted documents (private)</p>
          <ul className="mt-2 space-y-2">
            {documents.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{d.docType.replaceAll("_", " ")} — {d.fileName}</span>
                <span className="flex items-center gap-2">
                  <a
                    href={`/api/files/verification/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-olive-forest hover:underline"
                  >
                    <FileDown className="h-3.5 w-3.5" /> View
                  </a>
                  <span className="text-xs text-muted-foreground">{d.status}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {status === "PENDING" ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { setDecision("VERIFIED"); setDialog("decision"); }}>
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Approve
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setDecision("REJECTED"); setDialog("decision"); }}>
            <XCircle className="mr-1.5 h-3.5 w-3.5" /> Reject
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Decision recorded: {status}</p>
      )}

      <Dialog open={dialog === "decision"} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{decision === "VERIFIED" ? "Approve verification" : "Reject verification"}</DialogTitle>
            <DialogDescription>
              {decision === "VERIFIED"
                ? "The professional receives the verified badge and enters the priority request pool."
                : "The professional is notified with your note and can resubmit documents."}
            </DialogDescription>
          </DialogHeader>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Review note (stored on the audit trail)" />
          <Button
            className="w-full"
            variant={decision === "VERIFIED" ? "default" : "destructive"}
            onClick={submit}
            disabled={busy !== null}
          >
            {busy === "submit" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm {decision === "VERIFIED" ? "approval" : "rejection"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SuspendButton({ userId, isActive }: { userId: string; isActive: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act() {
    setBusy(true);
    await fetch("/api/admin/user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action: isActive ? "SUSPEND" : "ACTIVATE" }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <Button size="sm" variant={isActive ? "ghost" : "outline"} className={isActive ? "text-destructive" : ""} onClick={act} disabled={busy}>
      {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
      {isActive ? "Suspend" : "Reinstate"}
    </Button>
  );
}

export function DisputeActions({ disputeId, bookingStatus }: { disputeId: string; bookingStatus?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");
  const [resume, setResume] = useState(true);

  async function submit(status: "UNDER_REVIEW" | "RESOLVED" | "REJECTED") {
    setBusy(status);
    await fetch("/api/admin/dispute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disputeId, status, resolution: resolution || undefined, resumeBooking: resume }),
    });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <Textarea rows={2} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Arbitration note (audit-logged)" />
      {bookingStatus === "DISPUTED" && (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={resume} onChange={(e) => setResume(e.target.checked)} />
          Resume work on the booking when resolving
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {bookingStatus === "DISPUTED" && (
          <Button size="sm" variant="outline" onClick={() => submit("UNDER_REVIEW")} disabled={busy !== null}>
            Mark under review
          </Button>
        )}
        <Button size="sm" onClick={() => submit("RESOLVED")} disabled={busy !== null || resolution.trim().length < 5}>
          Resolve
        </Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => submit("REJECTED")} disabled={busy !== null}>
          Reject claim
        </Button>
      </div>
    </div>
  );
}
