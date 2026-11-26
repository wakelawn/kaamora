import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { BookingStatus, CommunityStatus, UrgentStatus, VerificationStatus } from "@/lib/constants";

const BOOKING_STYLES: Record<string, string> = {
  REQUESTED: "bg-muted text-foreground border-border",
  ACCEPTED: "bg-lime-tint text-olive-forest border-lime-brand/40",
  QUOTATION_SUBMITTED: "bg-amber-100 text-amber-900 border-amber-300",
  QUOTATION_APPROVED: "bg-lime-tint text-olive-forest border-lime-brand",
  SCHEDULED: "bg-lime-tint text-olive-forest border-lime-brand",
  RESCHEDULED: "bg-amber-50 text-amber-800 border-amber-200",
  PROFESSIONAL_EN_ROUTE: "bg-olive-forest text-cream border-olive-forest",
  IN_PROGRESS: "bg-olive-deep text-cream border-olive-deep",
  COMPLETED: "bg-lime-brand text-olive-deep border-lime-brand",
  PAYMENT_CONFIRMED: "bg-lime-tint text-olive-forest border-lime-brand",
  REVIEWED: "bg-olive-forest text-cream border-olive-forest",
  CANCELLED: "bg-muted text-muted-foreground border-border line-through",
  REJECTED: "bg-destructive/10 text-destructive border-destructive/30",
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
    VERIFIED: { label: "Verified", cls: "bg-lime-tint text-olive-forest border-lime-brand" },
    PENDING: { label: "Verification pending", cls: "bg-amber-100 text-amber-900 border-amber-300" },
    UNVERIFIED: { label: "Unverified", cls: "bg-muted text-muted-foreground border-border" },
    REJECTED: { label: "Verification rejected", cls: "bg-destructive/10 text-destructive border-destructive/30" },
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
    OPEN: { label: "Open to join", cls: "bg-lime-tint text-olive-forest border-lime-brand" },
    GROUPED: { label: "Group ready", cls: "bg-lime-tint text-olive-forest border-lime-brand/50" },
    PROFESSIONAL_ASSIGNED: { label: "Professional assigned", cls: "bg-olive-forest text-cream border-olive-forest" },
    QUOTATION_SUBMITTED: { label: "Quotation submitted", cls: "bg-amber-100 text-amber-900 border-amber-300" },
    IN_PROGRESS: { label: "Work in progress", cls: "bg-olive-deep text-cream border-olive-deep" },
    COMPLETED: { label: "Completed", cls: "bg-lime-brand text-olive-deep border-lime-brand" },
    CANCELLED: { label: "Cancelled", cls: "bg-muted text-muted-foreground border-border" },
  };
  const v = map[status] ?? { label: status, cls: "bg-muted" };
  return <Badge variant="outline" className={cn("font-medium", v.cls)}>{v.label}</Badge>;
}

export function UrgentStatusBadge({ status }: { status: UrgentStatus | string }) {
  const map: Record<string, { label: string; cls: string }> = {
    OPEN: { label: "Awaiting professional", cls: "bg-destructive/10 text-destructive border-destructive/40" },
    ACCEPTED: { label: "Accepted — on the way", cls: "bg-lime-tint text-olive-forest border-lime-brand" },
    EN_ROUTE: { label: "En route", cls: "bg-olive-forest text-cream border-olive-forest" },
    IN_PROGRESS: { label: "Repair in progress", cls: "bg-olive-deep text-cream border-olive-deep" },
    COMPLETED: { label: "Completed", cls: "bg-lime-brand text-olive-deep border-lime-brand" },
    CANCELLED: { label: "Cancelled", cls: "bg-muted text-muted-foreground border-border" },
    EXPIRED: { label: "Expired", cls: "bg-muted text-muted-foreground border-border" },
  };
  const v = map[status] ?? { label: status, cls: "bg-muted" };
  return <Badge variant="outline" className={cn("font-medium", v.cls)}>{v.label}</Badge>;
}
