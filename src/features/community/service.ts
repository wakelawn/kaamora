import "server-only";
import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/constants";

/** Best-effort bulk notification helper shared by community + urgent flows. */
export async function notifyManySafe(items: Array<{ userId: string; type: NotificationType; title: string; body: string; linkUrl?: string }>) {
  try {
    await db.notification.createMany({ data: items });
  } catch (err) {
    console.error("[notifications] failed:", err);
  }
}

export async function participantsOf(requestId: string) {
  return db.communityParticipant.findMany({ where: { requestId }, include: { user: { select: { id: true, name: true } } } });
}
