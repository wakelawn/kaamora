import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/services/status-badge";
import { BookingProgress } from "@/components/booking/booking-progress";
import { CustomerBookingActions } from "@/components/booking/customer-booking-actions";
import { MapPin, User, Phone, ReceiptText, ShieldAlert } from "lucide-react";
import Link from "next/link";

export default async function CustomerBookingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      service: { include: { category: true } },
      professional: { include: { user: { select: { name: true, phone: true, avatarUrl: true } } } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      quotations: { include: { items: true }, orderBy: { createdAt: "desc" } },
      payment: true,
      review: true,
      city: { select: { name: true } },
    },
  });
  if (!booking || booking.customerId !== dash.user.id) notFound();

  const latestQuotation = booking.quotations[0] ?? null;
  const photos = JSON.parse(booking.photosJson) as string[];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        {/* header */}
        <Card>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{booking.code}</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">{booking.service.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {booking.service.category.name} · {booking.kind === "FIXNOW" ? "FixNow urgent" : booking.kind === "COMMUNITY" ? "Community booking" : "Standard booking"}
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </div>
            <div className="mt-4">
              <BookingProgress status={booking.status} />
            </div>
            <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {booking.addressText}, {booking.city.name}
              </p>
              {booking.scheduledAt && (
                <p>Appointment: {new Date(booking.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              )}
            </div>
            <div className="mt-4 rounded-lg bg-muted/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Problem description</p>
              <p className="mt-1 text-sm leading-relaxed">{booking.problemDescription}</p>
              {photos.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">{photos.length} photo(s) attached</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* quotation */}
        {latestQuotation && (
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <ReceiptText className="h-4 w-4 text-olive-forest" /> Quotation
                </h3>
                <Badge variant="outline" className={latestQuotation.status === "APPROVED" ? "border-lime-brand text-olive-forest" : ""}>
                  {latestQuotation.status}
                </Badge>
              </div>
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="pb-2 font-medium">Item</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 text-right font-medium">Qty</th>
                    <th className="pb-2 text-right font-medium">Unit</th>
                    <th className="pb-2 text-right font-medium">Line</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {latestQuotation.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-2">{item.description}</td>
                      <td className="py-2 text-xs">{item.kind}</td>
                      <td className="py-2 text-right">{item.qty}</td>
                      <td className="py-2 text-right">₹{item.unitPrice}</td>
                      <td className="py-2 text-right font-medium">₹{item.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border text-sm">
                    <td colSpan={4} className="pt-2 text-right text-muted-foreground">Labour</td>
                    <td className="pt-2 text-right">₹{latestQuotation.labourTotal}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="text-right text-muted-foreground">Materials</td>
                    <td className="text-right">₹{latestQuotation.materialTotal}</td>
                  </tr>
                  <tr className="font-semibold">
                    <td colSpan={4} className="pt-1 text-right">Total</td>
                    <td className="pt-1 text-right text-olive-forest">₹{latestQuotation.total}</td>
                  </tr>
                </tfoot>
              </table>
              {latestQuotation.note && <p className="mt-2 text-xs text-muted-foreground">Note: {latestQuotation.note}</p>}
            </CardContent>
          </Card>
        )}

        {/* payment + review */}
        {(booking.payment || booking.review) && (
          <Card>
            <CardContent className="p-5 space-y-3">
              {booking.payment && (
                <div className="flex items-center justify-between rounded-lg bg-lime-tint p-3 text-sm">
                  <span className="font-semibold">Payment ({booking.payment.isDemo ? "demo" : booking.payment.method})</span>
                  <span>₹{booking.payment.amount} · {booking.payment.status}</span>
                </div>
              )}
              {booking.review && (
                <div className="rounded-lg border p-3">
                  <p className="text-sm font-semibold">Your review — {booking.review.rating}/5</p>
                  <p className="mt-1 text-sm text-muted-foreground">{booking.review.comment || "No comment"}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* sidebar */}
      <div className="space-y-5">
        <Card>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">Professional</h3>
            {booking.professional ? (
              <div className="mt-3 space-y-2 text-sm">
                <Link href={`/professionals/${booking.professional.id}`} className="flex items-center gap-2 font-semibold hover:underline">
                  <User className="h-4 w-4 text-olive-forest" /> {booking.professional.user.name}
                </Link>
                {(booking.status === "SCHEDULED" || booking.status === "RESCHEDULED" || booking.status === "PROFESSIONAL_EN_ROUTE" || booking.status === "IN_PROGRESS") && booking.professional.user.phone && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" /> {booking.professional.user.phone}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">{booking.professional.headline}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Matching professionals in your area have been notified. You&apos;ll get a notification when one accepts.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold">Actions</h3>
            <div className="mt-3">
              <CustomerBookingActions
                bookingId={booking.id}
                code={booking.code}
                status={booking.status}
                latestQuotation={
                  latestQuotation
                    ? {
                        id: latestQuotation.id,
                        total: latestQuotation.total,
                        labourTotal: latestQuotation.labourTotal,
                        materialTotal: latestQuotation.materialTotal,
                        status: latestQuotation.status,
                        note: latestQuotation.note,
                      }
                    : null
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="h-4 w-4 text-olive-forest" /> Timeline
            </h3>
            <ol className="mt-3 space-y-3">
              {booking.statusHistory.map((h) => (
                <li key={h.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lime-brand" />
                  <div>
                    <p className="font-medium">{h.toStatus.replaceAll("_", " ").toLowerCase()}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(h.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })} · by {h.changedByRole.toLowerCase()}
                      {h.note ? ` · ${h.note}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
