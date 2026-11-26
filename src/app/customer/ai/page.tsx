import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { AiAssistantWidget } from "@/components/marketing/ai-assistant-widget";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Info } from "lucide-react";

export default async function CustomerAiPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const conversations = await db.aiConversation.findMany({
    where: { userId: dash.user.id },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">AI Fix Assistant</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe the problem, attach a photo or speak. The assistant proposes a category, urgency and
            price indication — then you book the right service directly.
          </p>
        </div>
        <AiAssistantWidget />
      </div>

      <div className="space-y-5">
        <Card>
          <CardContent className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Info className="h-4 w-4 text-olive-forest" /> How to use it well
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>• Mention what the appliance/pipeline does and when it started.</li>
              <li>• Add a photo — it sharpens the category suggestion.</li>
              <li>• For sparks, burning smells or gas odours, stop and call emergency services first.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-olive-forest" /> Your past assessments
            </h3>
            {conversations.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No sessions yet — your triage history will appear here.</p>
            ) : (
              <ul className="mt-3 space-y-3 text-sm">
                {conversations.map((c) => {
                  const msgs = JSON.parse(c.messagesJson) as Array<{ role: string; content: string }>;
                  const first = msgs.find((m) => m.role === "user");
                  return (
                    <li key={c.id} className="rounded-lg border border-border p-3">
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        “{first?.content.slice(0, 120)}…”
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground/70">
                        {new Date(c.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
