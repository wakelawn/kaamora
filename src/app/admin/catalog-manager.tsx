"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function CategoryManager({
  categories,
}: {
  categories: Array<{ id: string; name: string; slug: string; basePriceFrom: number; isActive: boolean; serviceCount: number }>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [base, setBase] = useState(200);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE", name, basePriceFrom: base }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not create category.");
      return;
    }
    setName("");
    router.refresh();
  }

  async function toggle(id: string) {
    await fetch("/api/admin/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE", id }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <form onSubmit={createCategory} className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
        <div className="space-y-1.5">
          <label htmlFor="cname" className="text-xs font-medium text-muted-foreground">New category name</label>
          <Input id="cname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. EV Charger Fitting" className="w-56" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cbase" className="text-xs font-medium text-muted-foreground">From price (₹)</label>
          <Input id="cbase" type="number" min={0} value={base} onChange={(e) => setBase(Number(e.target.value))} className="w-28" />
        </div>
        <Button type="submit" disabled={busy || !name}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />} Add
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-xl border bg-card p-4">
            <div>
              <p className="text-sm font-semibold">{c.name}</p>
              <p className="text-xs text-muted-foreground">from ₹{c.basePriceFrom} · {c.serviceCount} services</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={c.isActive ? "border-lime-brand text-olive-forest" : "border-border text-muted-foreground"}>
                {c.isActive ? "Active" : "Hidden"}
              </Badge>
              <Button variant="ghost" size="icon" aria-label={`Toggle ${c.name}`} onClick={() => toggle(c.id)}>
                <Power className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
