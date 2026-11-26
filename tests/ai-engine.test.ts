import { describe, it, expect } from "vitest";
import { classifyRuleBased, detectEmergency } from "@/features/ai-assistant/engine";
import { haversineKm, urgencyBandbox } from "@/lib/geo";
import { assistantResultSchema } from "@/features/ai-assistant/engine";

describe("AI assistant rule-based fallback", () => {
  it("classifies the demo water-pump scenario", () => {
    const result = classifyRuleBased("My water pump is running but no water is coming into the tank.");
    expect(result.category).toBe("Water Pump Repair");
    expect(result.professional_type).toBe("Water Pump Technician");
    expect(result.requires_inspection).toBe(true);
    expect(["medium", "high"]).toContain(result.urgency);
  });

  it("classifies plumbing leaks", () => {
    const result = classifyRuleBased("Kitchen drain pipe leaking under the sink since morning.");
    expect(result.category).toBe("Plumbing");
    expect(result.professional_type).toBe("Plumber");
  });

  it("classifies electrical faults with a safety notice", () => {
    const result = classifyRuleBased("Switchboard is sparking when I plug something in.");
    expect(result.category).toBe("Electrical");
    expect(result.safety_notice).toBeTruthy();
  });

  it("routes emergencies to hotlines without repair instructions", () => {
    const text = "There is smoke coming from the mains wire and a burning smell";
    expect(detectEmergency(text)).toBe(true);
    const result = classifyRuleBased(text);
    expect(result.urgency).toBe("emergency");
    expect(result.emergency_hotline).toBe(true);
    expect(result.recommended_action).toMatch(/emergency services/i);
  });

  it("detects gas leaks as emergencies", () => {
    expect(detectEmergency("I smell gas leak near the cylinder")).toBe(true);
  });

  it("falls back to handyman for unknown problems", () => {
    const result = classifyRuleBased("Something odd is happening in my storeroom, hard to explain.");
    expect(result.category).toBe("General Maintenance");
    expect(result.professional_type).toBe("Handyman");
  });

  it("produces schema-valid output for arbitrary input", () => {
    const result = classifyRuleBased("Fridge not cooling properly since last night");
    expect(assistantResultSchema.safeParse(result).success).toBe(true);
  });
});

describe("geo helpers", () => {
  it("computes Jorhat→Titabor distance (~19km, real-world sanity bound)", () => {
    const d = haversineKm(26.7509, 94.2037, 26.5889, 94.3062);
    expect(d).toBeGreaterThan(15);
    expect(d).toBeLessThan(25);
  });

  it("returns zero for identical points", () => {
    expect(haversineKm(26.75, 94.2, 26.75, 94.2)).toBeCloseTo(0, 5);
  });

  it("bands urgency dispatch windows", () => {
    expect(urgencyBandbox(2)).toBe("near");
    expect(urgencyBandbox(7)).toBe("mid");
    expect(urgencyBandbox(30)).toBe("far");
  });
});
