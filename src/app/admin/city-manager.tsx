"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";

type LocalityRow = { name: string; lat: string; lng: string };

export function CityManager({ cities }: { cities: Array<{ id: string; name: string; state: string; localities: number }> }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [state, setState] = useState("Assam");
  const [lat, setLat] = useState("26.7509");
  const [lng, setLng] = useState("94.2037");
  const [localities, setLocalities] = useState<LocalityRow[]>([{ name: "", lat: "", lng: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/admin/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_CITY",
        name,
        state,
        centerLat: Number(lat),
        centerLng: Number(lng),
        localities: localities.filter((l) => l.name).map((l) => ({ name: l.name, lat: Number(l.lat || lat), lng: Number(l.lng || lng) })),
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not create the city.");
      return;
    }
    setName("");
    setLocalities([{ name: "", lat: "", lng: "" }]);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Enable a new city</h3>
          {error && <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert>}
          <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="city">City</Label>
                <Input id="city" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dibrugarh" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="state">State</Label>
                <Input id="state" value={state} onChange={(e) => setState(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="clat">Center lat</Label>
                <Input id="clat" value={lat} onChange={(e) => setLat(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="clng">Center lng</Label>
                <Input id="clng" value={lng} onChange={(e) => setLng(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Localities</Label>
              <div className="mt-2 space-y-2">
                {localities.map((l, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={l.name}
                      onChange={(e) => setLocalities((arr) => arr.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      placeholder={`Locality ${i + 1}`}
                      aria-label={`Locality ${i + 1} name`}
                    />
                    <Input
                      value={l.lat}
                      onChange={(e) => setLocalities((arr) => arr.map((x, j) => (j === i ? { ...x, lat: e.target.value } : x)))}
                      placeholder="lat"
                      className="w-24"
                      aria-label={`Locality ${i + 1} latitude`}
                    />
                    <Input
                      value={l.lng}
                      onChange={(e) => setLocalities((arr) => arr.map((x, j) => (j === i ? { ...x, lng: e.target.value } : x)))}
                      placeholder="lng"
                      className="w-24"
                      aria-label={`Locality ${i + 1} longitude`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove locality"
                      onClick={() => setLocalities((arr) => arr.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setLocalities((arr) => [...arr, { name: "", lat: "", lng: "" }])}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add locality
              </Button>
            </div>
            <Button type="submit" disabled={busy || !name}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Enable city
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Active cities</h3>
          <ul className="mt-4 space-y-2">
            {cities.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <MapPin className="h-4 w-4 text-olive-forest" /> {c.name}, {c.state}
                </span>
                <span className="text-xs text-muted-foreground">{c.localities} localities</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
