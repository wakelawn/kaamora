"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, Home, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type City = { id: string; name: string; localities: { id: string; name: string; lat: number; lng: number }[] };
type Address = { id: string; label: string; line1: string; localityId: string | null; cityId: string | null; lat: number; lng: number; isDefault?: boolean };

export function SettingsForm({
  user,
  addresses,
  cities,
}: {
  user: { name: string; email: string; phone: string | null; cityId: string | null };
  addresses: Address[];
  cities: City[];
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [cityId, setCityId] = useState(user.cityId ?? cities[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // address form
  const [addrLine, setAddrLine] = useState("");
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLocality, setAddrLocality] = useState("");
  const city = cities.find((c) => c.id === cityId);
  const locality = city?.localities.find((l) => l.id === addrLocality);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, cityId }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save.");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (addrLine.trim().length < 6) {
      setError("Address line is too short.");
      return;
    }
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        line1: addrLine,
        cityId,
        localityId: addrLocality || null,
        lat: locality?.lat,
        lng: locality?.lng,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not add the address.");
      return;
    }
    setAddrLine("");
    router.refresh();
  }

  async function removeAddress(id: string) {
    await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Profile</h3>
          {error && <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert>}
          {saved && <Alert className="mt-3"><AlertDescription>Profile updated.</AlertDescription></Alert>}
          <form onSubmit={saveProfile} className="mt-4 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email (cannot be changed)</Label>
              <Input id="email" value={user.email} disabled />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Mobile</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 …" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city">City</Label>
              <select
                id="city"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}, India</option>
                ))}
              </select>
            </div>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Saved addresses</h3>
          <ul className="mt-4 space-y-3">
            {addresses.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <Home className="h-3.5 w-3.5 text-olive-forest" /> {a.label}
                    {a.isDefault && <span className="rounded-full bg-lime-tint px-2 py-0.5 text-[10px] font-semibold text-olive-forest">default</span>}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{a.line1}</p>
                </div>
                <Button variant="ghost" size="icon" aria-label="Delete address" onClick={() => removeAddress(a.id)}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </li>
            ))}
            {addresses.length === 0 && <li className="text-sm text-muted-foreground">No addresses saved yet.</li>}
          </ul>
          <Separator className="my-5" />
          <h4 className="text-sm font-semibold">Add an address</h4>
          <form onSubmit={addAddress} className="mt-3 space-y-3" noValidate>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="alabel">Label</Label>
                <Input id="alabel" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="aloc">Locality</Label>
                <select
                  id="aloc"
                  value={addrLocality}
                  onChange={(e) => setAddrLocality(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
                >
                  <option value="">Choose…</option>
                  {city?.localities.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="aline">Full address</Label>
              <Input id="aline" value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder="House / street / landmark" />
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> Shared only with professionals you hire.
            </p>
            <Button type="submit" variant="outline">Add address</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
