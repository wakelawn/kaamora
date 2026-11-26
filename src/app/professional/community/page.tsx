import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { CommunityStatusBadge } from "@/components/services/status-badge";
import { CommunityProActions } from "@/features/professionals/community-actions";
import { Network, MapPin } from "lucide-react";

export default async function ProfessionalCommunityPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;
  const skillCategoryIds = (await db.professionalSkill.findMany({ where: { professionalId: profile.id } })).map((s) => s.categoryId);

  const requests = await db.communityRequest.findMany({
    where: {
      status: { in: ["GROUPED", "PROFESSIONAL_ASSIGNED", "QUOTATION_SUBMITTED", "IN_PROGRESS"] },
      OR: [
        { professionalId: profile.id },
        { professionalId: null, categoryId: { in: skillCategoryIds.length ? skillCategoryIds : ["-"] } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      locality: { select: { name: true } },
      participants: { include: { user: { select: { id: true, name: true } } } },
    },
    take: 30,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Network className="h-5 w-5 text-olive-forest" /> Community Jobs
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Grouped neighbourhood jobs. Take a group, quote once for the whole job with per-household shares,
          and every household approves its own share before you start.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {requests.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{r.title}</p>
                <CommunityStatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {r.category.name} · {r.locality.name} · {r.currentParticipants}/{r.targetParticipants} households · code {r.code}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" /> {r.participants.map((p) => p.user.name).join(", ")}
              </p>
              <div className="mt-4">
                <CommunityProActions
                  requestId={r.id}
                  status={r.status}
                  participants={r.participants.map((p) => ({ userId: p.userId, name: p.user.name }))}
                />
              </div>
            </CardContent>
          </Card>
        ))}
        {requests.length === 0 && (
          <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
            No community groups waiting in your categories right now.
          </p>
        )}
      </div>
    </div>
  );
}
