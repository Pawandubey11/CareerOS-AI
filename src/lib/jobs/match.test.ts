import { describe, expect, it } from "vitest";
import { matchRequirements } from "./match";

const requirements = [
  { label: "TypeScript", category: "SKILL", required: true, importance: 3 },
  { label: "React", category: "SKILL", required: false, importance: 2 },
  { label: "5 years experience", category: "EXPERIENCE", required: true, importance: 5 },
];

describe("matchRequirements", () => {
  it("scores only literal profile evidence and weights requirements", () => {
    const result = matchRequirements(requirements, "Built apps with TypeScript and React.");
    expect(result.matchedCount).toBe(2);
    expect(result.unmentionedCount).toBe(1);
    expect(result.score).toBe(50);
  });

  it("does not claim a missing phrase proves a candidate lacks it", () => {
    const result = matchRequirements(requirements, "");
    expect(result.score).toBe(0);
    expect(result.disclaimer).toContain("may still be satisfied");
  });

  it("returns null score for no requirements", () => {
    expect(matchRequirements([], "Anything").score).toBeNull();
  });
});
