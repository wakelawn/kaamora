"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function OnlineToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [online, setOnline] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(v: boolean) {
    setBusy(true);
    const res = await fetch("/api/profile/online", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOnline: v }),
    });
    setBusy(false);
    if (res.ok) {
      setOnline(v);
      router.refresh();
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2.5">
      <Switch id="online" checked={online} onCheckedChange={toggle} disabled={busy} />
      <Label htmlFor="online" className="flex items-center gap-2 text-sm font-medium">
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {online ? "Online — accepting requests" : "Offline"}
      </Label>
    </div>
  );
}
