import { z } from "zod";

export const URGENCY_LEVELS = ["low", "medium", "high", "emergency"] as const;

export const assistantResultSchema = z.object({
  category: z.string().min(2),
  categorySlug: z.string().min(2).optional(),
  possible_issue: z.string().min(4),
  urgency: z.enum(URGENCY_LEVELS),
  recommended_action: z.string().min(4),
  professional_type: z.string().min(2),
  requires_inspection: z.boolean().default(true),
  estimated_price_range: z.string().optional(),
  safety_notice: z.string().optional(),
  emergency_hotline: z.boolean().default(false),
  source: z.literal("ai").optional().default("ai"),
});

export type AssistantResult = z.infer<typeof assistantResultSchema>;

// Keyword table for the rule-based fallback classifier (works without AI).
const RULES: Array<{
  slug: string; category: string; professionalType: string; keywords: string[];
}> = [
  { slug: "plumbing", category: "Plumbing", professionalType: "Plumber", keywords: ["leak", "leaking", "tap", "faucet", "pipe", "drain", "toilet", "flush", "geyser", "sink", "basin", "waterlogging", "nali"] },
  { slug: "water-pump-repair", category: "Water Pump Repair", professionalType: "Water Pump Technician", keywords: ["pump", "motor", "tank", "borewell", "submersible", "no water", "pressure", "pump running"] },
  { slug: "electrical", category: "Electrical", professionalType: "Electrician", keywords: ["electric", "light", "bulb", "switch", "socket", "wiring", "short circuit", "mains", "fan", "shock", "inverter", "mcb", "fuse", "power cut", "spark"] },
  { slug: "appliance-repair", category: "Appliance Repair", professionalType: "Appliance Technician", keywords: ["washing machine", "fridge", "refrigerator", "microwave", "cooler", "mixer", "ac ", "air conditioner", "tv"] },
  { slug: "carpentry", category: "Carpentry", professionalType: "Carpenter", keywords: ["door", "hinge", "cupboard", "wardrobe", "chair", "table", "wood", "lock jammed", "drawer", "shelf"] },
  { slug: "pest-control", category: "Pest Control", professionalType: "Pest Control Operator", keywords: ["cockroach", "termite", "ant", "mosquito", "rat", "rodent", "pest", "insect"] },
  { slug: "home-cleaning", category: "Home Cleaning", professionalType: "Cleaning Professional", keywords: ["clean", "dust", "dirty", "stain", "sofa", "carpet", "bathroom cleaning", "housekeeping"] },
  { slug: "painting", category: "Painting", professionalType: "Painter", keywords: ["paint", "seepage", "damp", "wall crack", "putty", "discoloration", "peeling"] },
  { slug: "solar-services", category: "Solar Services", professionalType: "Solar Technician", keywords: ["solar", "panel", "solar inverter", "battery backup"] },
  { slug: "technology-support", category: "Technology Support", professionalType: "IT & Electronics Technician", keywords: ["wifi", "router", "computer", "laptop", "printer", "cctv", "internet"] },
  { slug: "general-maintenance", category: "General Maintenance", professionalType: "Handyman", keywords: ["crack", "cement", "roof", "terrace", "tile", "grout", "handyman", "repair"] },
];

const EMERGENCY_KEYWORDS = [
  "fire", "smoke", "burning smell", "gas leak", "gas smell", "lpg", "cylinder leak",
  "electric shock", "electrocution", "sparkling wire", "spark with", "short circuit fire",
  "sparks", "live wire", "flooding fast", "burst pipe", "collapsed", "bare wire",
];

export function detectEmergency(text: string): boolean {
  const t = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some((k) => t.includes(k));
}

/** Rule-based classification used when the AI service is unavailable. */
export function classifyRuleBased(text: string, hasPhoto = false): AssistantResult {
  const t = text.toLowerCase();

  if (detectEmergency(text)) {
    return {
      category: "Emergency Assistance",
      possible_issue: "Your description mentions signs of an immediate hazard (fire, smoke, gas or live electricity).",
      urgency: "emergency",
      recommended_action:
        "Stop using electricity/water mains if it is safe to reach the switch, keep everyone away from the area, and call emergency services first. KAAMORA professionals only attend once the hazard is controlled.",
      professional_type: "Not applicable — contact emergency services (112 / Fire 101 / Gas leak — 1906)",
      requires_inspection: false,
      emergency_hotline: true,
      safety_notice:
        "Never touch exposed wiring, flammable materials or a leaking gas cylinder yourself. This assistant cannot guide hazardous repairs.",
      source: "ai",
    };
  }

  let best: { rule: (typeof RULES)[number]; score: number } | null = null;
  for (const rule of RULES) {
    let score = 0;
    for (const k of rule.keywords) if (t.includes(k)) score += k.includes(" ") ? 2 : 1;
    if (score > 0 && (!best || score > best.score)) best = { rule, score };
  }

  if (!best) {
    return {
      category: "General Maintenance",
      possible_issue: "The description doesn't match a specific trade clearly — a multi-skill handyman can assess it on site.",
      urgency: hasPhoto ? "medium" : "low",
      recommended_action: "Book a handyman inspection. They can diagnose and either fix it or refer the right specialist.",
      professional_type: "Handyman",
      requires_inspection: true,
      estimated_price_range: "₹200–₹500 for inspection",
      emergency_hotline: false,
      source: "ai",
    };
  }

  const urgency = /no water|burst|overflow|spark|burnt|jam|stuck|broken|stopped working|not working/.test(t)
    ? "high"
    : /slow|noisy|occasional|smell|minor|small/.test(t)
      ? "low"
      : "medium";

  return {
    category: best.rule.category,
    categorySlug: best.rule.slug,
    possible_issue: `Likely relates to ${best.rule.category.toLowerCase()} — a professional should confirm the exact cause before repair.`,
    urgency,
    recommended_action:
      best.rule.slug === "water-pump-repair" && /pump.*(running|working).*no water|no water.*tank/.test(t)
        ? "Arrange an inspection by a qualified professional — common causes include a failed foot valve, airlock or dry-run protection."
        : `Book a ${best.rule.professionalType.toLowerCase()} visit for diagnosis and repair.`,
    professional_type: best.rule.professionalType,
    requires_inspection: true,
    safety_notice:
      best.rule.slug === "electrical"
        ? "If you see sparks, burning smell or feel heat from a switchboard, switch off the mains and treat it as urgent."
        : undefined,
    emergency_hotline: false,
    source: "ai",
  };
}
