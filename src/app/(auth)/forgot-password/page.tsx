"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { resetRequestSchema } from "@/schemas/auth";
import type { ResetRequestValues } from "@/schemas/auth.types";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ message: string; demoResetUrl?: string; demoNotice?: string } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetRequestValues>({ resolver: zodResolver(resetRequestSchema) });

  async function onSubmit(values: ResetRequestValues) {
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not process the request.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error. Please try again.");
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter your registered email and we&apos;ll create a reset link for you.
      </p>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {result ? (
        <div className="mt-6 space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>{result.message}</AlertDescription>
          </Alert>
          {result.demoResetUrl && (
            <div className="rounded-lg border border-dashed border-lime-brand bg-lime-tint p-4 text-sm">
              <p className="font-semibold">Demo mode — no email provider configured</p>
              <p className="mt-1 text-muted-foreground">{result.demoNotice}</p>
              <Link href={result.demoResetUrl} className="mt-3 inline-block font-semibold text-olive-forest underline">
                Open reset link
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create reset link
          </Button>
        </form>
      )}

      <p className="mt-6 text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-olive-forest hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
