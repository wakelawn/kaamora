import { NextRequest } from "next/server";
import { createReadStream, existsSync, statSync } from "fs";
import { Readable } from "stream";
import path from "path";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { fail, forbidden, unauthorized, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

/**
 * Authorized access to PRIVATE verification documents.
 * Only the document's owner (the professional) and ADMINs may read it.
 * The absolute storage path never appears in any response.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const doc = await db.professionalDocument.findUnique({
      where: { id },
      include: { professional: { include: { user: { select: { id: true } } } } },
    });
    if (!doc) return fail("Document not found.", 404);

    const isOwner = doc.professional.user.id === user.id;
    const isAdmin = user.role === "ADMIN";
    if (!isOwner && !isAdmin) return forbidden("You do not have access to this document.");

    const baseDir = path.resolve(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"));
    const resolved = path.resolve(doc.storagePath);
    if (!resolved.startsWith(baseDir + path.sep) || !existsSync(resolved)) {
      return fail("File missing from storage.", 404);
    }

    const nodeStream = createReadStream(resolved);
    const size = statSync(resolved).size;
    return new Response(Readable.toWeb(nodeStream) as ReadableStream, {
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Length": String(size),
        "Content-Disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
