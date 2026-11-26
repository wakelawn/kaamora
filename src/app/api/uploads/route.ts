import { NextRequest } from "next/server";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { getSession } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const PUBLIC_PURPOSES = new Set(["avatar", "booking-photo", "portfolio"]);
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOC_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Restricted file uploads.
 *  - purpose=verification → PRIVATE storage (uploads/), served only through
 *    /api/files/verification/[id] after an authorization check.
 *  - avatar / booking-photo / portfolio → public static content (public/uploads).
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return unauthorized();
    if (!rateLimit(`upload:${clientIp(req)}`, 20, 60_000)) {
      return fail("Too many uploads. Please wait a moment.", 429);
    }

    const form = await req.formData();
    const file = form.get("file");
    const purpose = String(form.get("purpose") ?? "");
    if (!(file instanceof File)) return fail("Attach a file in the 'file' field.");
    if (!PUBLIC_PURPOSES.has(purpose) && purpose !== "verification") {
      return fail("Unknown upload purpose.");
    }

    const allowed = purpose === "verification" ? DOC_TYPES : IMAGE_TYPES;
    if (!allowed.has(file.type)) {
      return fail(`Unsupported file type (${file.type}). Allowed: ${[...allowed].join(", ")}.`);
    }
    if (file.size > MAX_BYTES) return fail("File too large — maximum 5 MB.");

    const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "pdf";
    const id = randomUUID();

    if (purpose === "verification") {
      const dir = process.env.UPLOAD_DIR ?? "/home/z/my-project/uploads";
      const absDir = path.join(dir, "verification");
      mkdirSync(absDir, { recursive: true });
      const storagePath = path.join(absDir, `${id}.${ext}`);
      writeFileSync(storagePath, Buffer.from(await file.arrayBuffer()));
      // The response never exposes the absolute path; the DB record owns access.
      return ok({ purpose, fileName: file.name, mimeType: file.type, tempRef: `verification:${id}.${ext}` }, { status: 201 });
    }

    const publicDir = path.join(process.cwd(), "public", "uploads", purpose);
    mkdirSync(publicDir, { recursive: true });
    const fileName = `${id}.${ext}`;
    writeFileSync(path.join(publicDir, fileName), Buffer.from(await file.arrayBuffer()));
    return ok({ purpose, fileName: file.name, mimeType: file.type, url: `/uploads/${purpose}/${fileName}` }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
