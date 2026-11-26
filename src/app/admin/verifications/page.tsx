import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { VerificationBadge } from "@/components/services/status-badge";
import { VerificationActions } from "../admin-actions";
import { ShieldCheck, Inbox } from "lucide-react";

export default async function AdminVerificationsPage() {
  const pendingProfiles = await db.professionalProfile.findMany({
    where: { verificationStatus: "PENDING" },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      documents: true,
      locality: { select: { name: true } },
      skills: { include: { category: { select: { name: true } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  const decided = await db.professionalProfile.findMany({
    where: { verificationStatus: { in: ["VERIFIED", "REJECTED"] } },
    include: {
      user: { select: { name: true, email: true } },
      documents: true,
    },
    orderBy: { verifiedAt: "desc" },
    take: 10,
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <ShieldCheck className="h-5 w-5 text-olive-forest" /> Verifications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review submitted documents (private storage, authorized access only) and record the decision.
          Every decision writes to the audit log and notifies the professional.
        </p>
      </div>

      <div className="space-y-4">
        {pendingProfiles.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{p.user.name}</p>
                  <p className="text-xs text-muted-foreground">{p.user.email} · {p.user.phone}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.headline} · {p.locality?.name} · {p.experienceYears} yrs ·{" "}
                    {p.skills.map((s) => s.category.name).join(", ")}
                  </p>
                </div>
                <VerificationBadge status={p.verificationStatus} />
              </div>
              <div className="mt-4">
                <VerificationActions
                  professionalId={p.id}
                  status={p.verificationStatus}
                  documents={p.documents.map((d) => ({ id: d.id, docType: d.docType, fileName: d.fileName, status: d.status }))}
                />
              </div>
            </CardContent>
          </Card>
        ))}
        {pendingProfiles.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
              <Inbox className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No verifications waiting — the queue is clear.</p>
            </CardContent>
          </Card>
        )}
      </div>

      <section aria-labelledby="decided">
        <h3 id="decided" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent decisions</h3>
        <Card className="mt-3">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Professional</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Docs</th>
                  <th className="p-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {decided.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-medium">{p.user.name}</td>
                    <td className="p-4"><VerificationBadge status={p.verificationStatus} /></td>
                    <td className="p-4 text-muted-foreground">
                      {p.documents.map((d) => d.status.charAt(0) + d.status.slice(1).toLowerCase()).join(", ") || "—"}
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {p.verifiedAt ? new Date(p.verifiedAt).toLocaleDateString("en-IN") : "—"}
                    </td>
                  </tr>
                ))}
                {decided.length === 0 && (
                  <tr><td colSpan={4} className="p-6 text-center text-sm text-muted-foreground">No decisions yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
