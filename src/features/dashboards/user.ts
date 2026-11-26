import "server-only";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";

/** Shared loader for dashboard layouts: user + unread notification count. */
export async function getDashboardUser(role: "CUSTOMER" | "PROFESSIONAL" | "ADMIN") {
  const user = await getActiveUser();
  if (!user) return null;
  if (user.role !== role) return null;
  const unread = await db.notification.count({ where: { userId: user.id, isRead: false } });
  return { user, unread };
}
