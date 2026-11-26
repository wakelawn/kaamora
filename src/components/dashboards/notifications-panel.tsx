"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
};

export function NotificationsPanel({ initialUnread }: { initialUnread: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  async function openPanel() {
    setOpen(true);
    setLoading(true);
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications ?? []);
    }
    setLoading(false);
  }

  async function markAllRead() {
    await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    setItems((arr) => arr.map((n) => ({ ...n, isRead: true })));
    window.dispatchEvent(new Event("kaamora:notifications-read"));
  }

  return (
    <>
      <button
        onClick={openPanel}
        aria-label={`Notifications (${initialUnread} unread)`}
        className="relative rounded-md border border-border p-2 text-muted-foreground hover:bg-muted"
      >
        <Bell className="h-4.5 w-4.5" />
        {initialUnread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-lime-brand px-1 text-[10px] font-bold text-olive-deep">
            {initialUnread > 9 ? "9+" : initialUnread}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              Notifications
              <Button variant="ghost" size="sm" onClick={markAllRead}>
                <CheckCheck className="mr-1.5 h-4 w-4" /> Mark all read
              </Button>
            </DialogTitle>
          </DialogHeader>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((n) => (
                <li key={n.id} className={`py-3 ${n.isRead ? "opacity-60" : ""}`}>
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                      {n.type} · {new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                    </span>
                    {n.linkUrl && (
                      <Link href={n.linkUrl} onClick={() => setOpen(false)} className="text-xs font-semibold text-olive-forest hover:underline">
                        Open
                      </Link>
                    )}
                  </div>
                </li>
              ))}
              {items.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No notifications yet.</li>}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
