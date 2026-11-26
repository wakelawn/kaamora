import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Bell } from "lucide-react";

export default async function AdminNotificationsPage() {
  const notifications = await db.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { user: { select: { name: true, role: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Bell className="h-5 w-5 text-olive-forest" /> Notifications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform-wide notification stream (last 60). Every booking transition, verification decision and
          dispatch writes here.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y divide-border">
            {notifications.map((n) => (
              <li key={n.id} className="flex items-start gap-3 px-4 py-3">
                <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? "text-muted-foreground/40" : "text-olive-forest"}`} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {n.title}
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {n.type} → {n.user.role.toLowerCase()}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                </span>
              </li>
            ))}
            {notifications.length === 0 && <li className="p-6 text-sm text-muted-foreground">No notifications.</li>}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
