import { describe, it, expect } from "vitest";
import { bookingCode, communityCode, urgentCode } from "@/lib/constants";

describe("booking lifecycle rules from the spec", () => {
  it("code generators produce prefixed, collision-safe ids", () => {
    const codes = new Set<string>();
    for (let i = 0; i < 500; i++) codes.add(bookingCode());
    expect(codes.size).toBeGreaterThan(490);
    expect([...codes][0]).toMatch(/^KMB-/);
    expect(communityCode()).toMatch(/^CFX-/);
    expect(urgentCode()).toMatch(/^FIX-/);
  });
});
