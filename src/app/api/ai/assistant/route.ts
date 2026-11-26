import { NextRequest } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ok, fail, handleRouteError, rateLimit, clientIp } from "@/lib/api";
import { assistantResultSchema, classifyRuleBased, detectEmergency, type AssistantResult } from "@/features/ai-assistant/engine";
import { z } from "zod";

export const runtime = "nodejs";

const bodySchema = z.object({
  message: z.string().min(4, "Describe the problem in a few words").max(1200),
  imageDataUrl: z.string().startsWith("data:image/").max(4_500_000).optional(),
  sessionKey: z.string().min(8).max(64).optional(),
});

const SYSTEM_PROMPT = `You are the KAAMORA Fix Assistant for a hyperlocal service marketplace in Tier-2/3 Indian cities (starting with Jorhat, Assam).
Your ONLY job: look at a customer's description (and optional photo) of a household or small-business problem and output a preliminary triage.

Respond with STRICT JSON only, no markdown fences, matching exactly:
{
  "category": one of ["Plumbing","Electrical","Carpentry","Appliance Repair","Painting","Home Cleaning","Pest Control","Solar Services","Water Pump Repair","Technology Support","General Maintenance"],
  "possible_issue": "one plain sentence on the likely cause (non-technical, easy English)",
  "urgency": "low" | "medium" | "high" | "emergency",
  "recommended_action": "one short sentence, always an inspection/booking action",
  "professional_type": "the trade to send, e.g. Plumber",
  "requires_inspection": true,
  "estimated_price_range": "₹from–₹to indication or omit",
  "safety_notice": "include ONLY for electrical/gas/hazard cases, 1 sentence"
}

Hard rules you must never break:
- NEVER provide repair instructions for electrical mains, gas connections, or anything hazardous. Never give step-by-step repair guidance at all — customers are unqualified.
- If the description suggests fire, smoke, burning smell, gas leak, live wire or electric shock: set urgency "emergency", emergency_hotline true, and recommend calling emergency services (112; fire 101; gas leak 1906) BEFORE booking.
- Diagnoses are preliminary guidance only; always frame them as likely causes needing professional confirmation.
- Unknown problems: category "General Maintenance", professional_type "Handyman".
- Prices are indicative labour ranges for a Tier-2 city; keep them modest (₹150–₹2000 typical).`;

type AiConversationMessage = { role: "user" | "assistant"; content: string; ts: string };

async function callAi(message: string, imageDataUrl?: string): Promise<AssistantResult | null> {
  try {
    const zai = await ZAI.create();
    const userContent: unknown = imageDataUrl
      ? [
          { type: "text", text: message },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ]
      : message;

    const response = imageDataUrl
      ? await (zai.chat.completions.createVision as unknown as (
          args: Record<string, unknown>
        ) => Promise<{ choices?: Array<{ message?: { content?: string } }> }>)({
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userContent },
          ],
          thinking: { type: "disabled" },
        })
      : await zai.chat.completions.create({
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: message },
          ],
        });

    const raw = response.choices?.[0]?.message?.content;
    if (!raw) return null;
    // Strip accidental fences and pick the outermost JSON object.
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    const parsed = assistantResultSchema.safeParse(JSON.parse(cleaned.slice(start, end + 1)));
    return parsed.success ? parsed.data : null;
  } catch (err) {
    console.error("[ai-assistant] AI call failed, falling back to rules:", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!rateLimit(`ai:${session?.sub ?? clientIp(req)}`, 12, 60_000)) {
      return fail("The assistant is busy right now — please wait a minute before asking again.", 429);
    }

    const body = bodySchema.parse(await req.json());
    const sessionKey = body.sessionKey ?? crypto.randomUUID();

    const aiResult = await callAi(body.message, body.imageDataUrl);
    const isEmergency = detectEmergency(body.message);
    // Emergency always overrides AI output for safety.
    const result: AssistantResult =
      isEmergency || !aiResult ? classifyRuleBased(body.message, Boolean(body.imageDataUrl)) : aiResult;

    // Persist conversation history (non-blocking failure is acceptable for a triage widget)
    let conversationId: string | undefined;
    try {
      const existing = await db.aiConversation.findFirst({ where: { sessionKey } });
      const entry: AiConversationMessage = { role: "user", content: body.message, ts: new Date().toISOString() };
      const reply: AiConversationMessage = { role: "assistant", content: JSON.stringify(result), ts: new Date().toISOString() };
      if (existing) {
        const messages = JSON.parse(existing.messagesJson) as AiConversationMessage[];
        const updated = [...messages.slice(-9), entry, reply];
        const conv = await db.aiConversation.update({
          where: { id: existing.id },
          data: { messagesJson: JSON.stringify(updated), userId: session?.sub ?? existing.userId },
        });
        conversationId = conv.id;
      } else {
        const conv = await db.aiConversation.create({
          data: { sessionKey, userId: session?.sub ?? null, messagesJson: JSON.stringify([entry, reply]) },
        });
        conversationId = conv.id;
      }
    } catch (err) {
      console.error("[ai-assistant] history persist failed:", err);
    }

    return ok({
      sessionKey,
      conversationId: conversationId ?? null,
      result,
      disclaimer:
        "Preliminary guidance only — a professional confirms the actual issue on site. Not a substitute for emergency services.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
