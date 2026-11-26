"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Upload, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Slider } from "@/components/ui/slider";
import { onboardingSchema } from "@/schemas/auth";
import type { OnboardingValues } from "@/schemas/auth.types";
import { cn } from "@/lib/utils";

type City = { id: string; name: string; state: string; localities: { id: string; name: string }[] };
type Category = { id: string; name: string; slug: string };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ProfessionalOnboardingPage() {
  const router = useRouter();
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<{ docType: string; status: "idle" | "uploading" | "done" }[]>([
    { docType: "ID_PROOF", status: "idle" },
    { docType: "SKILL_CERT", status: "idle" },
  ]);
  const [avail, setAvail] = useState<boolean[]>([false, true, true, true, true, true, true]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema) as unknown as Resolver<OnboardingValues>,
    defaultValues: {
      serviceRadiusKm: 8,
      experienceYears: 3,
      skillCategoryIds: [],
      availability: [],
      bio: "",
    },
  });

  const cityId = watch("cityId");
  const localityId = watch("localityId");
  const radius = watch("serviceRadiusKm");
  const experience = watch("experienceYears");
  const skills = watch("skillCategoryIds");
  const phone = register("phone");

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        setCities(d.cities ?? []);
        setCategories((d.categories ?? []).filter((c: Category) => c.slug !== "more-services"));
        if (d.cities?.length) setValue("cityId", d.cities[0].id, { shouldValidate: false });
      })
      .catch(() => setError("Could not load cities and categories."));
  }, [setValue]);

  const selectedCity = useMemo(() => cities.find((c) => c.id === cityId), [cities, cityId]);

  useEffect(() => {
    if (selectedCity && !selectedCity.localities.some((l) => l.id === localityId)) {
      setValue("localityId", "", { shouldValidate: false });
    }
  }, [selectedCity, localityId, setValue]);

  function toggleSkill(id: string) {
    const next = skills.includes(id) ? skills.filter((s) => s !== id) : [...skills, id];
    setValue("skillCategoryIds", next, { shouldValidate: true });
  }

  function toggleDay(idx: number) {
    const next = [...avail];
    next[idx] = !next[idx];
    setAvail(next);
  }

  async function uploadDoc(docType: string, file: File) {
    setUploadState((s) => s.map((u) => (u.docType === docType ? { ...u, status: "uploading" } : u)));
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", "verification");
    const upRes = await fetch("/api/uploads", { method: "POST", body: form });
    const up = await upRes.json();
    if (!upRes.ok) {
      setError(up.error ?? "Upload failed.");
      setUploadState((s) => s.map((u) => (u.docType === docType ? { ...u, status: "idle" } : u)));
      return;
    }
    const regRes = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docType, fileName: up.fileName, tempRef: up.tempRef, mimeType: up.mimeType }),
    });
    if (!regRes.ok) {
      const d = await regRes.json();
      setError(d.error ?? "Could not register the document.");
    }
    setUploadState((s) => s.map((u) => (u.docType === docType ? { ...u, status: "done" } : u)));
  }

  async function onSubmit(values: OnboardingValues) {
    setError(null);
    setSubmitting(true);
    try {
      const withAvailability: OnboardingValues = {
        ...values,
        availability: avail
          .map((enabled, weekday) =>
            enabled ? { weekday, startMinute: 8 * 60, endMinute: 18 * 60 } : null
          )
          .filter((x): x is { weekday: number; startMinute: number; endMinute: number } => x !== null),
      };
      const res = await fetch("/api/onboarding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withAvailability),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save your profile.");
        return;
      }
      router.replace("/professional");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-olive-forest">Become a KAAMORA Professional</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Set up your professional profile</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This is how customers find you. Verification documents are stored privately and reviewed by the
        KAAMORA operations team — only your verification badge is ever shown publicly.
      </p>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-8" noValidate>
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Your trade</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="headline">Professional headline</Label>
              <Input id="headline" placeholder="e.g. Plumbing & water pump specialist" {...register("headline")} />
              {errors.headline && <p className="text-xs text-destructive">{errors.headline.message}</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bio">About your work</Label>
              <Textarea id="bio" rows={3} placeholder="Experience, specialities, service style…" {...register("bio")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Mobile number</Label>
              <Input id="phone" placeholder="+91 90000 00000" {...phone} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="experience">Experience (years)</Label>
              <div className="flex items-center gap-3">
                <Slider
                  value={[experience]}
                  min={0}
                  max={40}
                  step={1}
                  onValueChange={(v) => setValue("experienceYears", v[0])}
                  aria-label="Years of experience"
                />
                <span className="w-8 text-right text-sm font-semibold">{experience}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Where you work</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>City</Label>
              <Select value={cityId} onValueChange={(v) => setValue("cityId", v, { shouldValidate: true })}>
                <SelectTrigger aria-label="City"><SelectValue placeholder="Choose city" /></SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}, {c.state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.cityId && <p className="text-xs text-destructive">{errors.cityId.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Base locality</Label>
              <Select value={localityId} onValueChange={(v) => setValue("localityId", v, { shouldValidate: true })}>
                <SelectTrigger aria-label="Locality"><SelectValue placeholder="Choose locality" /></SelectTrigger>
                <SelectContent>
                  {selectedCity?.localities.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.localityId && <p className="text-xs text-destructive">{errors.localityId.message}</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Service radius — {radius} km</Label>
              <Slider
                value={[radius]}
                min={1}
                max={50}
                step={1}
                onValueChange={(v) => setValue("serviceRadiusKm", v[0])}
                aria-label="Service radius in kilometres"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Skills</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pick every category you can handle — customers filter by these.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => toggleSkill(c.id)}
                aria-pressed={skills.includes(c.id)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  skills.includes(c.id)
                    ? "border-lime-brand bg-lime-tint text-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-olive-forest/50"
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
          {errors.skillCategoryIds && <p className="mt-2 text-xs text-destructive">{errors.skillCategoryIds.message}</p>}
        </section>

        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Weekly availability</h2>
          <p className="mt-1 text-sm text-muted-foreground">Default working window 8:00–18:00. Fine-tune anytime from the calendar.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {WEEKDAYS.map((day, idx) => (
              <label key={day} className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm",
                avail[idx] ? "border-lime-brand bg-lime-tint" : "border-border"
              )}>
                <Checkbox checked={avail[idx]} onCheckedChange={() => toggleDay(idx)} aria-label={`Available on ${day}`} />
                {day}
              </label>
            ))}
          </div>
          {errors.availability && <p className="mt-2 text-xs text-destructive">{errors.availability.message}</p>}
        </section>

        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Verification documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Private storage, reviewed by admins only. Customers only see a verified badge.
          </p>
          <div className="mt-4 space-y-3">
            {uploadState.map((u) => (
              <div key={u.docType} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <p className="text-sm font-semibold">{u.docType === "ID_PROOF" ? "Government ID (Aadhaar / voter ID)" : "Skill certificate (optional)"}</p>
                  <p className="text-xs text-muted-foreground">JPG, PNG or PDF · max 5 MB</p>
                </div>
                {u.status === "done" ? (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-olive-forest">
                    <CheckCircle2 className="h-4 w-4" /> Uploaded
                  </span>
                ) : (
                  <Label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm font-medium hover:bg-lime-tint",
                      u.status === "uploading" && "opacity-60"
                    )}
                  >
                    {u.status === "uploading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Upload
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadDoc(u.docType, f);
                      }}
                    />
                  </Label>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col-reverse items-stretch gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            You can edit everything later in Settings. Documents can be added before your first job.
          </p>
          <Button type="submit" disabled={submitting} className="sm:min-w-44">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Finish onboarding
          </Button>
        </div>
      </form>
    </div>
  );
}
