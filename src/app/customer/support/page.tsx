import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { LifeBuoy, Phone, Mail, Scale, MapPin } from "lucide-react";
import Link from "next/link";

export default async function CustomerSupportPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const disputes = await db.dispute.findMany({
    where: { raisedById: dash.user.id },
    orderBy: { createdAt: "desc" },
    include: { booking: { select: { code: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Support</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Reach the KAAMORA operations team, or raise a formal dispute on a booking.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <Phone className="h-5 w-5 text-olive-forest" />
            <h3 className="mt-3 font-semibold">Call support</h3>
            <p className="mt-1 text-sm text-muted-foreground">Mon–Sat, 8:00–20:00 IST</p>
            <p className="mt-2 text-sm font-semibold">1800-XXX-KAAM (demo)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <Mail className="h-5 w-5 text-olive-forest" />
            <h3 className="mt-3 font-semibold">Email</h3>
            <p className="mt-1 text-sm text-muted-foreground">Response within one working day</p>
            <p className="mt-2 text-sm font-semibold">support@kaamora.example</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <MapPin className="h-5 w-5 text-olive-forest" />
            <h3 className="mt-3 font-semibold">Operations office</h3>
            <p className="mt-1 text-sm text-muted-foreground">Jorhat, Assam — 785001</p>
            <p className="mt-2 text-xs text-muted-foreground">(demo address for the buildathon)</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <h3 className="flex items-center gap-2 font-semibold">
            <Scale className="h-4 w-4 text-olive-forest" /> Your disputes
          </h3>
          {disputes.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No disputes raised. If a booking goes wrong, open it from{" "}
              <Link href="/customer/bookings" className="font-semibold text-olive-forest underline">My Bookings</Link>{" "}
              and use “Raise dispute”.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {disputes.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium">{d.booking?.code ?? d.communityRequestId ?? "Dispute"}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{d.reason}</p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{d.status}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="bg-olive-deep text-cream">
        <CardContent className="flex items-start gap-3 p-5">
          <LifeBuoy className="mt-0.5 h-5 w-5 text-lime-brand" />
          <div>
            <p className="text-sm font-semibold text-lime-soft">Safety first</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/70">
              For fires, gas leaks, electric shock or structural danger, call emergency services immediately
              (All-in-one 112 · Fire 101 · Gas leak 1906). KAAMORA&apos;s FixNow network is for property repairs
              — not for life-threatening emergencies.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
