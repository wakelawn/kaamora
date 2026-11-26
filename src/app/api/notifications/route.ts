import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, unauthorized, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const [notifications, unread] = await Promise.all([
      db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
      db.notification.count({ where: { userId: user.id, isRead: false } }),
    ]);
    return ok({ notifications, unread });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await req.json().catch(() => ({ id: undefined }));
    if (typeof id === "string") {
      await db.notification.updateMany({ where: { id, userId: user.id }, data: { isRead: true } });
    } else {
      await db.notification.updateMany({ where: { userId: user.id }, data: { isRead: true } });
    }
    return ok({ success: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
