import { describe, expect, it } from "vitest";
import { discoveryBatchSchema } from "./discovery-batch";

describe("multi-board discovery input", () => {
  it("accepts multiple valid ATS boards and public feeds", () => {
    const result = discoveryBatchSchema.parse({
      sources: [
        { provider: "GREENHOUSE", board: "acme" },
        { provider: "LEVER", board: "example" },
        { provider: "REMOTEOK" },
      ],
    });
    expect(result.sources).toHaveLength(3);
  });
  it("requires a board slug for ATS providers", () => {
    expect(() => discoveryBatchSchema.parse({ sources: [{ provider: "ASHBY" }] })).toThrow();
  });
  it("rejects duplicate sources and oversized batches", () => {
    expect(() => discoveryBatchSchema.parse({ sources: [{ provider: "REMOTEOK" }, { provider: "REMOTEOK" }] })).toThrow();
    expect(() => discoveryBatchSchema.parse({ sources: Array.from({ length: 11 }, () => ({ provider: "REMOTEOK" })) })).toThrow();
  });
});
