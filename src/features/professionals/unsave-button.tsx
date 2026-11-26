"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UnsaveButton({ professionalId }: { professionalId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Remove from saved"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/saved/${professionalId}`, { method: "DELETE" });
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4 fill-lime-brand text-lime-brand" />}
    </Button>
  );
}

export function SaveToggleButton({ professionalId, initiallySaved }: { professionalId: string; initiallySaved: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    if (saved) {
      await fetch(`/api/saved/${professionalId}`, { method: "DELETE" });
      setSaved(false);
    } else {
      await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professionalId }),
      });
      setSaved(true);
    }
    router.refresh();
    setBusy(false);
  }

  return (
    <Button variant="outline" size="sm" onClick={toggle} disabled={busy} className={saved ? "border-lime-brand text-olive-forest" : ""}>
      <Heart className={`mr-1.5 h-4 w-4 ${saved ? "fill-lime-brand text-lime-brand" : ""}`} />
      {saved ? "Saved" : "Save"}
    </Button>
  );
}
