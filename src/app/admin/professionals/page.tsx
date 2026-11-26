import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { VerificationBadge } from "@/components/services/status-badge";
import { SuspendButton } from "../admin-actions";
import Link from "next/link";

export default async function AdminProfessionalsPage() {
  const professionals = await db.professionalProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true, isActive: true } },
      locality: { select: { name: true } },
      skills: { include: { category: { select: { name: true } } } },
      _count: { select: { bookings: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Professionals</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {professionals.length} professionals. Verification lives in the{" "}
          <Link href="/admin/verifications" className="font-semibold text-olive-forest underline">Verifications</Link> console.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Name</th>
                  <th className="p-4 font-medium">Skills</th>
                  <th className="p-4 font-medium">Base</th>
                  <th className="p-4 font-medium">Jobs</th>
                  <th className="p-4 font-medium">Rating</th>
                  <th className="p-4 font-medium">Verification</th>
                  <th className="p-4 font-medium text-right">Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {professionals.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4">
                      <Link href={`/professionals/${p.id}`} className="font-medium hover:underline">{p.user.name}</Link>
                      <p className="text-xs text-muted-foreground">{p.user.email}</p>
                    </td>
                    <td className="p-4 text-xs text-muted-foreground">{p.skills.map((s) => s.category.name).join(", ") || "—"}</td>
                    <td className="p-4">{p.locality?.name ?? "—"}</td>
                    <td className="p-4">{p._count.bookings}</td>
                    <td className="p-4">{p.ratingCount ? `${p.avgRating.toFixed(1)} (${p.ratingCount})` : "—"}</td>
                    <td className="p-4"><VerificationBadge status={p.verificationStatus} /></td>
                    <td className="p-4 text-right">
                      {p.user.isActive ? (
                        <SuspendButton userId={p.userId} isActive />
                      ) : (
                        <SuspendButton userId={p.userId} isActive={false} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
