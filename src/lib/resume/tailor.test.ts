import { describe, expect, it } from "vitest";
import { buildTailoringPlan, resumeReviewReadiness } from "./tailor";

describe("evidence-first resume tailoring", () => {
  it("prioritizes verified facts and never includes unverified claims", () => {
    const plan = buildTailoringPlan({
      targetRole: "Frontend Developer",
      jobDescription: "React TypeScript accessibility",
      facts: [
        { id: "f1", category: "Projects", value: "Built a React interface", verified: true },
        { id: "f2", category: "Skills", value: "TypeScript", verified: false },
      ],
    });
    expect(plan.prioritizedFacts.map((fact) => fact.factId)).toEqual(["f1"]);
    expect(plan.coveredKeywords).toContain("react");
    expect(plan.uncoveredKeywords).toContain("typescript");
  });
  it("requires factuality, ATS review and candidate approval", () => {
    expect(resumeReviewReadiness({ factualityPassed: true, atsReviewed: true, candidateApproved: false }).ready).toBe(false);
    expect(resumeReviewReadiness({ factualityPassed: true, atsReviewed: true, candidateApproved: true }).ready).toBe(true);
  });
});
