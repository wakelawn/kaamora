"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Wrench } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { BookingDialog, type BookableService } from "@/components/booking/booking-dialog";

/**
 * Public marketplace actions. Booking is reserved for signed-in customers;
 * everything else (browse, filter, profiles) stays public.
 */
export function MarketplaceActions({
  services,
  initialServiceSlug,
  openCommunityIds,
}: {
  services: BookableService[];
  initialServiceSlug?: string;
  openCommunityIds?: string[];
}) {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [me, setMe] = useState<{ role?: string; authenticated: boolean } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe({ role: d.user?.role, authenticated: Boolean(d.user) }));
  }, []);

  function handleBook() {
    if (!me?.authenticated) {
      window.location.href = `/login?next=${encodeURIComponent("/services")}`;
      return;
    }
    if (me.role !== "CUSTOMER") {
      setCommunityOpen(true);
      return;
    }
    setBookingOpen(true);
  }

  return (
    <>
      <Button onClick={handleBook} size="sm" className="sm:min-w-36">
        <Wrench className="mr-1.5 h-4 w-4" /> Book a Service
      </Button>

      <Dialog open={communityOpen} onOpenChange={setCommunityOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Customers book, professionals fulfil</DialogTitle>
            <DialogDescription>
              Booking requests come from customer accounts. As a{" "}
              {me?.role === "PROFESSIONAL" ? "professional" : "team member"}, your workspace is the{" "}
              {me?.role === "PROFESSIONAL" ? (
                <a href="/professional/jobs" className="font-semibold text-olive-forest underline">jobs board</a>
              ) : (
                <a href="/admin" className="font-semibold text-olive-forest underline">admin dashboard</a>
              )}
              .
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <BookingDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        services={services}
        initialServiceSlug={initialServiceSlug}
      />
    </>
  );
}
