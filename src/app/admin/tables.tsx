import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { CommunityStatusBadge, UrgentStatusBadge } from "@/components/services/status-badge";

export async function AdminCommunityPage() {
  const requests = await db.communityRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      locality: { select: { name: true } },
      professional: { include: { user: { select: { name: true } } } },
      _count: { select: { participants: true } },
    },
  });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Community Fix</h2>
        <p className="mt-1 text-sm text-muted-foreground">All neighbourhood groups with participant counts and status.</p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Code</th>
                  <th className="p-4 font-medium">Title</th>
                  <th className="p-4 font-medium">Category</th>
                  <th className="p-4 font-medium">Locality</th>
                  <th className="p-4 font-medium">Participants</th>
                  <th className="p-4 font-medium">Professional</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="p-4 font-mono text-xs">{r.code}</td>
                    <td className="p-4 font-medium">{r.title}</td>
                    <td className="p-4">{r.category.name}</td>
                    <td className="p-4">{r.locality.name}</td>
                    <td className="p-4">{r.currentParticipants}/{r.targetParticipants}</td>
                    <td className="p-4">{r.professional?.user.name ?? "—"}</td>
                    <td className="p-4"><CommunityStatusBadge status={r.status} /></td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr><td colSpan={7} className="p-6 text-center text-sm text-muted-foreground">No community requests yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export async function AdminUrgentPage() {
  const requests = await db.urgentRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      locality: { select: { name: true } },
      professional: { include: { user: { select: { name: true } } } },
    },
  });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Urgent Requests (FixNow)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Priority network activity. Acceptance is exclusive — one professional per request.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="p-4 font-medium">Code</th>
                  <th className="p-4 font-medium">Category</th>
                  <th className="p-4 font-medium">Locality</th>
                  <th className="p-4 font-medium">Professional</th>
                  <th className="p-4 font-medium">ETA window</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="p-4 font-mono text-xs">{r.code}</td>
                    <td className="p-4">{r.category.name}</td>
                    <td className="p-4">{r.locality?.name ?? "—"}</td>
                    <td className="p-4">{r.professional?.user.name ?? "—"}</td>
                    <td className="p-4">{r.arrivalWindowMinutes ? `≤ ${r.arrivalWindowMinutes} min` : "—"}</td>
                    <td className="p-4"><UrgentStatusBadge status={r.status} /></td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr><td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">No urgent requests yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
