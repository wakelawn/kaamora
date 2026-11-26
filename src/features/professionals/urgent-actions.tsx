"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Zap, Bike, PlayCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UrgentStatusBadge } from "@/components/services/status-badge";

export function UrgentActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(method: "PUT" | "PATCH", body: object, key: string) {
    setBusy(key);
    setError(null);
    const res = await fetch("/api/urgent", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="flex flex-wrap gap-2">
        {status === "OPEN" && (
          <Button size="sm" onClick={() => act("PUT", { id }, "accept")} disabled={busy !== null}>
            {busy === "accept" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Zap className="mr-1.5 h-3.5 w-3.5" />} Accept urgent job
          </Button>
        )}
        {status === "ACCEPTED" && (
          <Button size="sm" onClick={() => act("PATCH", { id, status: "EN_ROUTE" }, "route")} disabled={busy !== null}>
            <Bike className="mr-1.5 h-3.5 w-3.5" /> En route
          </Button>
        )}
        {status === "EN_ROUTE" && (
          <Button size="sm" onClick={() => act("PATCH", { id, status: "IN_PROGRESS" }, "start")} disabled={busy !== null}>
            <PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Start repair
          </Button>
        )}
        {status === "IN_PROGRESS" && (
          <Button size="sm" onClick={() => act("PATCH", { id, status: "COMPLETED" }, "done")} disabled={busy !== null}>
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Complete
          </Button>
        )}
      </div>
    </div>
  );
}

export function UrgentStatusInline({ status }: { status: string }) {
  return <UrgentStatusBadge status={status} />;
}
