import { describe, it, expect } from "vitest";
import { canTransition, isTerminalStatus, TRANSITIONS, type BookingStatus } from "@/lib/constants";

describe("booking state machine", () => {
  it("defines the complete happy path", () => {
    const happyPath: BookingStatus[] = [
      "REQUESTED",
      "ACCEPTED",
      "QUOTATION_SUBMITTED",
      "QUOTATION_APPROVED",
      "SCHEDULED",
      "PROFESSIONAL_EN_ROUTE",
      "IN_PROGRESS",
      "COMPLETED",
      "PAYMENT_CONFIRMED",
      "REVIEWED",
    ];
    // Customer acts on: quotation approval, payment confirmation, review.
    const customerFrom = new Set(["QUOTATION_SUBMITTED", "COMPLETED", "PAYMENT_CONFIRMED"]);
    for (let i = 0; i < happyPath.length - 1; i++) {
      const role = customerFrom.has(happyPath[i]) ? "CUSTOMER" : "PROFESSIONAL";
      expect(
        canTransition(happyPath[i], happyPath[i + 1], role),
        `${happyPath[i]} → ${happyPath[i + 1]} as ${role}`
      ).toBe(true);
    }
  });

  it("enforces role permissions", () => {
    expect(canTransition("REQUESTED", "ACCEPTED", "CUSTOMER")).toBe(false);
    expect(canTransition("REQUESTED", "ACCEPTED", "PROFESSIONAL")).toBe(true);
    expect(canTransition("QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "CUSTOMER")).toBe(true);
    expect(canTransition("QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "PROFESSIONAL")).toBe(false);
    expect(canTransition("COMPLETED", "PAYMENT_CONFIRMED", "PROFESSIONAL")).toBe(false);
    expect(canTransition("IN_PROGRESS", "COMPLETED", "PROFESSIONAL")).toBe(true);
    expect(canTransition("IN_PROGRESS", "COMPLETED", "CUSTOMER")).toBe(false);
  });

  it("blocks skipping steps", () => {
    expect(canTransition("REQUESTED", "IN_PROGRESS", "PROFESSIONAL")).toBe(false);
    expect(canTransition("REQUESTED", "COMPLETED", "PROFESSIONAL")).toBe(false);
    expect(canTransition("ACCEPTED", "REVIEWED", "CUSTOMER")).toBe(false);
    expect(canTransition("SCHEDULED", "IN_PROGRESS", "PROFESSIONAL")).toBe(false);
  });

  it("supports cancellation and dispute exits", () => {
    expect(canTransition("REQUESTED", "CANCELLED", "CUSTOMER")).toBe(true);
    expect(canTransition("REQUESTED", "CANCELLED", "PROFESSIONAL")).toBe(false);
    expect(canTransition("IN_PROGRESS", "DISPUTED", "CUSTOMER")).toBe(true);
    expect(canTransition("DISPUTED", "IN_PROGRESS", "ADMIN")).toBe(true);
    expect(canTransition("DISPUTED", "IN_PROGRESS", "CUSTOMER")).toBe(false);
    expect(canTransition("DISPUTED", "CANCELLED", "ADMIN")).toBe(true);
  });

  it("supports rescheduling", () => {
    expect(canTransition("SCHEDULED", "RESCHEDULED", "CUSTOMER")).toBe(true);
    expect(canTransition("SCHEDULED", "RESCHEDULED", "PROFESSIONAL")).toBe(true);
    expect(canTransition("RESCHEDULED", "SCHEDULED", "CUSTOMER")).toBe(true);
  });

  it("marks terminal states", () => {
    for (const s of ["REVIEWED", "CANCELLED", "REJECTED"] as BookingStatus[]) {
      expect(isTerminalStatus(s)).toBe(true);
    }
    expect(isTerminalStatus("IN_PROGRESS")).toBe(false);
    expect(Object.keys(TRANSITIONS).length).toBeGreaterThanOrEqual(14);
  });
});
