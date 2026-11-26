import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";

export default async function AdminSettingsPage() {
  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { actor: { select: { name: true, role: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings &amp; audit trail</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sensitive administrator actions — verification decisions, suspensions, dispute arbitration,
          catalogue changes — are append-only recorded here.
        </p>
      </div>
      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-4 font-medium">Action</th>
                <th className="p-4 font-medium">Entity</th>
                <th className="p-4 font-medium">Actor</th>
                <th className="p-4 font-medium">When</th>
                <th className="p-4 font-medium">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-4 font-mono text-xs">{l.action}</td>
                  <td className="p-4 text-xs">{l.entityType}</td>
                  <td className="p-4 text-xs">{l.actor ? `${l.actor.name} (${l.actor.role.toLowerCase()})` : "system"}</td>
                  <td className="p-4 text-xs text-muted-foreground">
                    {new Date(l.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                  </td>
                  <td className="p-4 max-w-56 truncate font-mono text-[11px] text-muted-foreground">{l.metadataJson ?? "—"}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-sm text-muted-foreground">No audit entries yet.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
