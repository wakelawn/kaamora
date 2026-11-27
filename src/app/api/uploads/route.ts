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

function matchesMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "application/pdf") {
    return buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  return false;
}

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

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!matchesMagicBytes(bytes, file.type)) {
      return fail("File contents do not match the declared file type.", 400);
    }

    const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "pdf";
    const id = randomUUID();

    if (purpose === "verification") {
      const dir = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
      const absDir = path.join(dir, "verification");
      mkdirSync(absDir, { recursive: true });
      const storagePath = path.join(absDir, `${id}.${ext}`);
      writeFileSync(storagePath, bytes);
      // The response never exposes the absolute path; the DB record owns access.
      return ok({ purpose, fileName: file.name, mimeType: file.type, tempRef: `verification:${id}.${ext}` }, { status: 201 });
    }

    const publicDir = path.join(process.cwd(), "public", "uploads", purpose);
    mkdirSync(publicDir, { recursive: true });
    const fileName = `${id}.${ext}`;
    writeFileSync(path.join(publicDir, fileName), bytes);
    return ok({ purpose, fileName: file.name, mimeType: file.type, url: `/uploads/${purpose}/${fileName}` }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
