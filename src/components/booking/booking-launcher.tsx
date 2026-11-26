"use client";

import { useState } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookingDialog, type BookableService } from "./booking-dialog";

/** Dashboard-side launcher for the booking dialog. */
export function BookingLauncher({ services }: { services: BookableService[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} className="sm:min-w-44">
        <PlusCircle className="mr-2 h-4 w-4" /> Book a service
      </Button>
      <BookingDialog open={open} onOpenChange={setOpen} services={services} />
    </>
  );
}
