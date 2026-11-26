"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Zap, Siren, ArrowRight, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UrgentStatusBadge } from "@/components/services/status-badge";

type UrgentRequest = {
  id: string; code: string; description: string; addressText: string; status: string;
  createdAt: string; arrivalWindowMinutes?: number | null;
  category?: { name: string };
  professional?: { user?: { name: string } } | null;
  booking?: { id: string; code: string; status: string } | null;
};
type Category = { id: string; name: string; slug: string };
type City = { id: string; name: string; localities: { id: string; name: string; lat: number; lng: number }[] };

export default function CustomerFixNow() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [mine, setMine] = useState<UrgentRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [addressText, setAddressText] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        setCities(d.cities ?? []);
        setCityId(d.cities?.[0]?.id ?? "");
        setCategoryId(d.cities?.[0] ? "" : "");
      });
    load();
  }, []);

  async function load() {
    const res = await fetch("/api/urgent");
    if (res.ok) {
      const data = await res.json();
      setMine(data.mine ?? []);
    }
  }

  const fixnowCategories = useMemo(() => {
    const eligibleSlugs = ["plumbing", "electrical", "water-pump-repair", "appliance-repair", "general-maintenance"];
    return categories.filter((c) => eligibleSlugs.includes(c.slug));
  }, [categories]);

  useEffect(() => {
    if (!categoryId && fixnowCategories.length > 0) setCategoryId(fixnowCategories[0].id);
  }, [fixnowCategories, categoryId]);

  const city = cities.find((c) => c.id === cityId);
  const locality = city?.localities.find((l) => l.id === localityId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!categoryId) {
      setError("Choose what is broken.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/urgent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          cityId,
          localityId: localityId || null,
          addressText,
          description,
          lat: locality?.lat,
          lng: locality?.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not raise the urgent request.");
        return;
      }
      setDescription("");
      setAddressText("");
      load();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Zap className="h-5 w-5 text-lime-brand" /> FixNow — urgent repairs
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Burst pipes, property electrical outages, pump breakdowns, lock-outs and urgent appliance
            failures. Nearby eligible professionals are notified instantly; the first available one accepts
            and gives you an arrival window based on real distance.
          </p>
        </div>
        <p className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs leading-relaxed text-destructive sm:max-w-xs">
          <Siren className="mt-0.5 h-4 w-4 shrink-0" />
          Not for emergencies: fire / gas leak / electric shock → call 112 now.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold">Raise an urgent request</h3>
            {error && <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert>}
            <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>What&apos;s broken</Label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    aria-label="Category"
                    className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    <option value="">Choose…</option>
                    {fixnowCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <select
                    value={cityId}
                    onChange={(e) => { setCityId(e.target.value); setLocalityId(""); }}
                    aria-label="City"
                    className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                  >
                    {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Locality</Label>
                <select
                  value={localityId}
                  onChange={(e) => setLocalityId(e.target.value)}
                  aria-label="Locality"
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="">Choose…</option>
                  {city?.localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="uaddr">Address</Label>
                <Input id="uaddr" value={addressText} onChange={(e) => setAddressText(e.target.value)} placeholder="House / street / landmark" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="udesc">Describe the urgency</Label>
                <Textarea id="udesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Burst pipe in the courtyard — water spreading fast, mains closed for now." />
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                Dispatch to nearby professionals
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h3 className="font-semibold">Your urgent requests</h3>
          {mine.map((u) => (
            <Card key={u.id}>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{u.category?.name} <span className="text-xs text-muted-foreground">· {u.code}</span></p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{u.description}</p>
                  </div>
                  <UrgentStatusBadge status={u.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {u.professional?.user?.name
                      ? `${u.professional.user.name} · ETA ≤ ${u.arrivalWindowMinutes ?? 60} min`
                      : "Waiting for a nearby professional to accept…"}
                  </span>
                  {u.booking && (
                    <a href={`/customer/bookings/${u.booking.id}`} className="flex items-center gap-1 font-semibold text-olive-forest hover:underline">
                      Booking {u.booking.code} <ArrowRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {mine.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No urgent requests yet. For life-threatening emergencies always call <PhoneCall className="inline h-3 w-3" /> 112 first.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
