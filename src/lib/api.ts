// Shared API-route helpers: uniform JSON responses, zod-friendly error
// handling, and a lightweight in-memory fixed-window rate limiter.
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data as object, init);
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function unauthorized(message = "Sign in to continue") {
  return fail(message, 401);
}

export function forbidden(message = "You do not have access to this resource") {
  return fail(message, 403);
}

export function handleRouteError(err: unknown) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return fail(first ? `${first.path.join(".")}: ${first.message}` : "Invalid input", 422);
  }
  console.error("[api]", err);
  const message =
    process.env.NODE_ENV === "production"
      ? "Unexpected server error"
      : err instanceof Error
        ? err.message
        : "Unexpected server error";
  return fail(message, 500);
}

// ─── Rate limiting (fixed window, per key) ──────────────────────────────────

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 1000) {
    for (const [k, v] of buckets) {
      if (v.resetAt < now) buckets.delete(k);
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return "local";
}
