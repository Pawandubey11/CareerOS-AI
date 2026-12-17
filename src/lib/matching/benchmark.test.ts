import { describe, expect, it } from "vitest";
import { runMatchBenchmark } from "./benchmark";

describe("synthetic matching benchmark", () => {
 it("catches the missing-must-have false positive missed by keyword-only baseline", () => {
  const result=runMatchBenchmark();
  expect(result.summary.total).toBe(2);
  expect(result.summary.passed).toBe(2);
  expect(result.summary.baselineMustHaveFalsePositives).toBe(1);
  expect(result.summary.unifiedMustHaveFalsePositives).toBe(0);
 });
});
