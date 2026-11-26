import { LABEL_MAP, type BookingStatus } from "./status-labels";

const ORDER: BookingStatus[] = [
  "REQUESTED",
  "ACCEPTED",
  "QUOTATION_SUBMITTED",
  "QUOTATION_APPROVED",
  "SCHEDULED",
  "PROFESSIONAL_EN_ROUTE",
  "IN_PROGRESS",
  "COMPLETED",
  "PAYMENT_CONFIRMED",
  "REVIEWED",
];

const LABELS = LABEL_MAP;

export function BookingProgress({ status }: { status: string }) {
  const idx = ORDER.indexOf(status as BookingStatus);
  const pct = idx >= 0 ? ((idx + 1) / ORDER.length) * 100 : status === "CANCELLED" || status === "REJECTED" ? 100 : 0;

  return (
    <div aria-label={`Booking progress: ${LABELS[status as BookingStatus] ?? status}`}>
      <div className="flex items-center gap-1.5">
        {ORDER.map((s, i) => (
          <span
            key={s}
            title={LABELS[s]}
            className={`h-1.5 flex-1 rounded-full ${idx >= i ? "bg-lime-brand" : "bg-border"}`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Step {idx + 1} of {ORDER.length} — {LABELS[status as BookingStatus] ?? status}
      </p>
      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-border">
        <div className="h-full bg-lime-brand transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
