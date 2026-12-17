import { describe, expect, it } from "vitest";
import { applicationEventKey, reconcileApplicationEvents } from "./reconcile";

describe("application event reconciliation", () => {
  const batch = [
    { externalId: "evt-1", fromStatus: "SAVED" as const, toStatus: "PLANNING" as const, occurredAt: "2026-01-01T10:00:00Z" },
    { externalId: "evt-2", fromStatus: "PLANNING" as const, toStatus: "APPLIED" as const, occurredAt: "2026-01-02T10:00:00Z" },
  ];
  it("applies ordered events and ends in the latest status", () => {
    const result = reconcileApplicationEvents("SAVED", [...batch].reverse());
    expect(result.finalStatus).toBe("APPLIED");
    expect(result.accepted).toHaveLength(2);
    expect(result.conflicts).toHaveLength(0);
  });
  it("is idempotent when an event has already been processed", () => {
    const result = reconcileApplicationEvents("PLANNING", [batch[0]], ["external:evt-1"]);
    expect(result.finalStatus).toBe("PLANNING");
    expect(result.duplicates).toHaveLength(1);
  });
  it("rejects stale and illegal transitions without changing state", () => {
    const result = reconcileApplicationEvents("SAVED", [
      { fromStatus: "APPLIED", toStatus: "OFFER", occurredAt: "2026-01-01T10:00:00Z" },
      { fromStatus: "SAVED", toStatus: "OFFER", occurredAt: "2026-01-02T10:00:00Z" },
    ]);
    expect(result.finalStatus).toBe("SAVED");
    expect(result.conflicts).toHaveLength(2);
  });
  it("reports invalid timestamps and creates stable fallback keys", () => {
    const invalid = { toStatus: "APPLIED" as const, occurredAt: "not-a-date" };
    expect(reconcileApplicationEvents("SAVED", [invalid]).conflicts).toHaveLength(1);
    expect(applicationEventKey(batch[0])).toBe("external:evt-1");
  });
});
