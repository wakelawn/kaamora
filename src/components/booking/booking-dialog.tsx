"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type BookableService = { id: string; name: string; slug: string; basePriceFrom: number; categoryName: string; categorySlug: string; categoryId: string };
type City = { id: string; name: string; localities: { id: string; name: string; lat: number; lng: number }[] };
type Address = { id: string; label: string; line1: string; localityId: string | null; cityId: string | null; lat: number; lng: number };

/**
 * Booking dialog — customer selects a service, address and describes the
 * problem. Unauthenticated users are sent to login with a return path.
 */
export function BookingDialog({
  open,
  onOpenChange,
  services,
  initialServiceSlug,
  defaultCityId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  services: BookableService[];
  initialServiceSlug?: string;
  defaultCityId?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cities, setCities] = useState<City[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [serviceSlug, setServiceSlug] = useState(initialServiceSlug ?? services[0]?.slug ?? "");
  const [cityId, setCityId] = useState(defaultCityId ?? "");
  const [localityId, setLocalityId] = useState("");
  const [addressText, setAddressText] = useState("");
  const [problemDescription, setProblemDescription] = useState("");
  const [slot, setSlot] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        setCities(d.cities ?? []);
        const first = d.cities?.[0];
        setCityId((c) => c || first?.id || "");
      });
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setCityId((c) => c || d.user.city?.id || "");
        }
      });
    fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d) => setAddresses(d.addresses ?? []))
      .catch(() => undefined);
  }, [open]);

  useEffect(() => {
    if (initialServiceSlug) setServiceSlug(initialServiceSlug);
  }, [initialServiceSlug]);

  const service = services.find((s) => s.slug === serviceSlug);
  const city = cities.find((c) => c.id === cityId);
  const locality = city?.localities.find((l) => l.id === localityId);

  // Use the chosen locality's centroid as the request location (demo mode —
  // real GPS/browser coordinates replace this; PostGIS powers production).
  const coords = {
    lat: locality?.lat ?? city?.localities[0]?.lat ?? 26.7509,
    lng: locality?.lng ?? city?.localities[0]?.lng ?? 94.2037,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!service) {
      setError("Choose a service to book.");
      return;
    }
    if (addressText.trim().length < 6) {
      setError("Enter your full address so the professional can find you.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          addressId: addresses.find((a) => a.cityId === cityId)?.id ?? null,
          addressText: addressText,
          lat: coords.lat,
          lng: coords.lng,
          cityId: cityId || cities[0]?.id,
          localityId: localityId || null,
          problemDescription: problemDescription,
          preferredSlot: slot || null,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/services")}`);
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Could not create the booking.");
        return;
      }
      onOpenChange(false);
      router.push(data.redirectTo ?? "/customer/bookings");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book a service</DialogTitle>
          <DialogDescription>
            Your request goes to verified professionals in your area. You approve the quotation before any work starts.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label>Service</Label>
            <select
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
              aria-label="Service to book"
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.categoryName} — {s.name} (from ₹{s.basePriceFrom})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>City</Label>
              <select
                value={cityId}
                onChange={(e) => {
                  setCityId(e.target.value);
                  setLocalityId("");
                }}
                aria-label="City"
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Locality</Label>
              <select
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
                aria-label="Locality"
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Choose locality</option>
                {city?.localities.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="addr">Full address</Label>
            {addresses.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setAddressText(a.line1);
                      if (a.cityId) setCityId(a.cityId);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                      addressText === a.line1 ? "border-lime-brand bg-lime-tint" : "border-border bg-card"
                    )}
                  >
                    <Home className="h-3 w-3" /> {a.label}
                  </button>
                ))}
              </div>
            )}
            <Input
              id="addr"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="House / street / landmark"
            />
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> Exact location is shared only with the professional you hire.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="desc">Describe the problem</Label>
            <Textarea
              id="desc"
              rows={3}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="e.g. Kitchen drain pipe leaking under the sink since morning."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slot">Preferred visit slot (optional)</Label>
            <Input id="slot" type="datetime-local" value={slot} onChange={(e) => setSlot(e.target.value)} />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit booking request
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
