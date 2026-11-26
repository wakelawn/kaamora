"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, CheckCircle2, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type City = { id: string; name: string; localities: { id: string; name: string }[] };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ProfessionalSettingsForm({
  profile,
  skillIds,
  availability,
  cities,
  categories,
  documents,
}: {
  profile: {
    headline: string; bio: string; phone: string | null; cityId: string | null;
    localityId: string | null; serviceRadiusKm: number; experienceYears: number; isOnline: boolean;
  };
  skillIds: string[];
  availability: Array<{ weekday: number; startMinute: number; endMinute: number }>;
  cities: City[];
  categories: Array<{ id: string; name: string }>;
  documents: Array<{ id: string; docType: string; status: string; createdAt: string }>;
}) {
  const router = useRouter();
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [cityId, setCityId] = useState(profile.cityId ?? cities[0]?.id ?? "");
  const [localityId, setLocalityId] = useState(profile.localityId ?? "");
  const [radius, setRadius] = useState(profile.serviceRadiusKm);
  const [experience, setExperience] = useState(profile.experienceYears);
  const [skills, setSkills] = useState<string[]>(skillIds);
  const [days, setDays] = useState<boolean[]>(
    WEEKDAYS.map((_, i) => availability.some((a) => a.weekday === i))
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const city = cities.find((c) => c.id === cityId);

  function toggleSkill(id: string) {
    setSkills((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const payload = {
      headline,
      bio,
      phone,
      cityId,
      localityId,
      serviceRadiusKm: radius,
      experienceYears: experience,
      skillCategoryIds: skills,
      availability: days.map((on, weekday) =>
        on
          ? (availability.find((a) => a.weekday === weekday) ?? { weekday, startMinute: 8 * 60, endMinute: 18 * 60 })
          : null
      ).filter((x): x is { weekday: number; startMinute: number; endMinute: number } => x !== null),
    };
    const res = await fetch("/api/onboarding", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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

  async function uploadDoc(docType: string, file: File) {
    setUploading(docType);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", "verification");
    const up = await fetch("/api/uploads", { method: "POST", body: form });
    const upData = await up.json();
    if (!up.ok) {
      setError(upData.error ?? "Upload failed.");
      setUploading(null);
      return;
    }
    await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docType, fileName: upData.fileName, tempRef: upData.tempRef, mimeType: upData.mimeType }),
    });
    setUploading(null);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Professional profile</h3>
          {error && <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert>}
          {saved && <Alert className="mt-3"><AlertDescription>Profile saved.</AlertDescription></Alert>}
          <form onSubmit={save} className="mt-4 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="h">Headline</Label>
              <Input id="h" value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b">About</Label>
              <Textarea id="b" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p">Mobile</Label>
              <Input id="p" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>City</Label>
                <select value={cityId} onChange={(e) => { setCityId(e.target.value); setLocalityId(""); }} aria-label="City" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Locality</Label>
                <select value={localityId} onChange={(e) => setLocalityId(e.target.value)} aria-label="Locality" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
                  <option value="">Choose…</option>
                  {city?.localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Service radius — {radius} km</Label>
              <Slider value={[radius]} min={1} max={50} onValueChange={(v) => setRadius(v[0])} aria-label="Service radius" />
            </div>
            <div className="space-y-1.5">
              <Label>Experience — {experience} years</Label>
              <Slider value={[experience]} min={0} max={40} onValueChange={(v) => setExperience(v[0])} aria-label="Experience" />
            </div>
            <div>
              <Label>Skills</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => toggleSkill(c.id)}
                    aria-pressed={skills.includes(c.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium",
                      skills.includes(c.id) ? "border-lime-brand bg-lime-tint text-olive-forest" : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Working days (8:00–18:00)</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((d, i) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDays((arr) => arr.map((v, j) => (j === i ? !v : v)))}
                    aria-pressed={days[i]}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium",
                      days[i] ? "border-lime-brand bg-lime-tint text-olive-forest" : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    {d.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save profile
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold">Verification documents</h3>
          <p className="mt-1 text-xs text-muted-foreground">Private storage — reviewed only by KAAMORA operations.</p>
          <div className="mt-4 space-y-3">
            {["ID_PROOF", "ADDRESS_PROOF", "SKILL_CERT"].map((t) => {
              const existing = documents.find((d) => d.docType === t);
              const labels: Record<string, string> = { ID_PROOF: "Government ID", ADDRESS_PROOF: "Address proof", SKILL_CERT: "Skill certificate" };
              return (
                <div key={t} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">{labels[t]}</p>
                    {existing && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 className="h-3 w-3" />
                        {new Date(existing.createdAt).toLocaleDateString("en-IN")} ·{" "}
                        <Badge variant="outline" className={existing.status === "APPROVED" ? "border-lime-brand text-olive-forest" : existing.status === "REJECTED" ? "border-destructive/40 text-destructive" : ""}>
                          {existing.status}
                        </Badge>
                      </p>
                    )}
                  </div>
                  {existing?.status === "PENDING" ? (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-olive-forest">
                      <CheckCircle2 className="h-4 w-4" /> Awaiting review
                    </span>
                  ) : (
                    <Label className="flex cursor-pointer items-center gap-2 rounded-md bg-secondary px-3 py-2 text-xs font-medium hover:bg-lime-tint">
                      {uploading === t ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      {existing ? "Replace" : "Upload"}
                      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && uploadDoc(t, e.target.files[0])} />
                    </Label>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
