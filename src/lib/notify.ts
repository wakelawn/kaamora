import "server-only";
import { db } from "@/lib/db";
import type { NotificationType } from "@/lib/constants";

export async function notify(params: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
}) {
  await db.notification.create({ data: params });
}

export async function notifyMany(userIds: string[], params: Omit<Parameters<typeof notify>[0], "userId">) {
  await db.notification.createMany({
    data: userIds.map((userId) => ({ ...params, userId })),
  });
}
