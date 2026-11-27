import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { BookingStatus, CommunityStatus, UrgentStatus, VerificationStatus } from "@/lib/constants";

const BOOKING_STYLES: Record<string, string> = {
  REQUESTED: "bg-muted text-cream border-border",
  ACCEPTED: "bg-lime-tint text-lime-soft border-lime-brand/40",
  QUOTATION_SUBMITTED: "bg-amber-950/70 text-amber-200 border-amber-500/40",
  QUOTATION_APPROVED: "bg-lime-tint text-lime-soft border-lime-brand/50",
  SCHEDULED: "bg-lime-tint text-lime-soft border-lime-brand/50",
  RESCHEDULED: "bg-amber-950/60 text-amber-200 border-amber-500/35",
  PROFESSIONAL_EN_ROUTE: "bg-olive-forest text-cream border-lime-brand/40",
  IN_PROGRESS: "bg-olive-deep text-cream border-lime-brand/40",
  COMPLETED: "bg-lime-brand text-olive-deep border-lime-brand",
  PAYMENT_CONFIRMED: "bg-lime-tint text-lime-soft border-lime-brand/50",
  REVIEWED: "bg-olive-forest text-cream border-lime-brand/40",
  CANCELLED: "bg-muted text-muted-foreground border-border line-through",
  REJECTED: "bg-destructive/15 text-red-300 border-destructive/40",
  DISPUTED: "bg-destructive text-destructive-foreground border-destructive",
};

const LABELS: Record<string, string> = {
  REQUESTED: "Requested",
  ACCEPTED: "Accepted",
  QUOTATION_SUBMITTED: "Quotation submitted",
  QUOTATION_APPROVED: "Quotation approved",
  SCHEDULED: "Scheduled",
  RESCHEDULED: "Rescheduled",
  PROFESSIONAL_EN_ROUTE: "Professional en route",
  IN_PROGRESS: "Work in progress",
  COMPLETED: "Completed",
  PAYMENT_CONFIRMED: "Payment confirmed",
  REVIEWED: "Reviewed",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
  DISPUTED: "Disputed",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="outline" className={cn("border font-medium", BOOKING_STYLES[status] ?? "bg-muted", className)}>
      {LABELS[status] ?? status.replaceAll("_", " ").toLowerCase()}
    </Badge>
  );
}

export function VerificationBadge({ status, className }: { status: string; className?: string }) {
  const map: Record<VerificationStatus, { label: string; cls: string }> = {
    VERIFIED: { label: "Verified", cls: "bg-lime-tint text-lime-soft border-lime-brand/50" },
    PENDING: { label: "Verification pending", cls: "bg-amber-950/70 text-amber-200 border-amber-500/40" },
    UNVERIFIED: { label: "Unverified", cls: "bg-muted text-muted-foreground border-border" },
    REJECTED: { label: "Verification rejected", cls: "bg-destructive/15 text-red-300 border-destructive/40" },
  };
  const v = map[status as VerificationStatus] ?? map.UNVERIFIED;
  return (
    <Badge variant="outline" className={cn("font-medium", v.cls, className)}>
      {v.label}
    </Badge>
  );
}

export function CommunityStatusBadge({ status }: { status: CommunityStatus | string }) {
  const map: Record<string, { label: string; cls: string }> = {
    OPEN: { label: "Open to join", cls: "bg-lime-tint text-lime-soft border-lime-brand/50" },
    GROUPED: { label: "Group ready", cls: "bg-lime-tint text-lime-soft border-lime-brand/50" },
    PROFESSIONAL_ASSIGNED: { label: "Professional assigned", cls: "bg-olive-forest text-cream border-lime-brand/40" },
    QUOTATION_SUBMITTED: { label: "Quotation submitted", cls: "bg-amber-950/70 text-amber-200 border-amber-500/40" },
    IN_PROGRESS: { label: "Work in progress", cls: "bg-olive-deep text-cream border-lime-brand/40" },
    COMPLETED: { label: "Completed", cls: "bg-lime-brand text-olive-deep border-lime-brand" },
    CANCELLED: { label: "Cancelled", cls: "bg-muted text-muted-foreground border-border" },
  };
  const v = map[status] ?? { label: status, cls: "bg-muted" };
  return <Badge variant="outline" className={cn("font-medium", v.cls)}>{v.label}</Badge>;
}

export function UrgentStatusBadge({ status }: { status: UrgentStatus | string }) {
  const map: Record<string, { label: string; cls: string }> = {
    OPEN: { label: "Awaiting professional", cls: "bg-destructive/15 text-red-300 border-destructive/40" },
    ACCEPTED: { label: "Accepted — on the way", cls: "bg-lime-tint text-lime-soft border-lime-brand/50" },
    EN_ROUTE: { label: "En route", cls: "bg-olive-forest text-cream border-lime-brand/40" },
    IN_PROGRESS: { label: "Repair in progress", cls: "bg-olive-deep text-cream border-lime-brand/40" },
    COMPLETED: { label: "Completed", cls: "bg-lime-brand text-olive-deep border-lime-brand" },
    CANCELLED: { label: "Cancelled", cls: "bg-muted text-muted-foreground border-border" },
    EXPIRED: { label: "Expired", cls: "bg-muted text-muted-foreground border-border" },
  };
  const v = map[status] ?? { label: status, cls: "bg-muted" };
  return <Badge variant="outline" className={cn("font-medium", v.cls)}>{v.label}</Badge>;
}
