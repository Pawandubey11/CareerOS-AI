import { describe, expect, it } from "vitest";
import { buildApplicationPackage } from "./package";

describe("buildApplicationPackage", () => {
  const base = {
    company: "Example Co",
    roleTitle: "Frontend Developer",
    jobUrl: "https://jobs.example.com/apply",
    jobDescription: "React and TypeScript experience required. SQL is a plus.",
  };

  it("builds a job-specific package using verified candidate facts only", () => {
    const result = buildApplicationPackage({
      ...base,
      facts: [
        { id: "f1", category: "Skills", value: "React and TypeScript", verified: true },
        { id: "f2", category: "Skills", value: "Kubernetes", verified: false },
      ],
    });
    expect(result.tailoring.prioritizedFacts.map((fact) => fact.factId)).toEqual(["f1"]);
    expect(result.coverLetterBrief.evidenceToHighlight[0]?.factId).toBe("f1");
    expect(result.submissionMode).toBe("CANDIDATE_CONFIRMED");
    expect(result.checklist.some((item) => item.includes("personally approve"))).toBe(true);
  });

  it("rejects non-HTTPS and credential-bearing employer URLs", () => {
    expect(() => buildApplicationPackage({ ...base, jobUrl: "http://jobs.example.com/apply", facts: [] })).toThrow();
    expect(() => buildApplicationPackage({ ...base, jobUrl: "https://user:pass@jobs.example.com/apply", facts: [] })).toThrow();
  });

  it("does not invent evidence when no verified facts exist", () => {
    const result = buildApplicationPackage({
      ...base,
      facts: [{ id: "f1", category: "Skills", value: "React", verified: false }],
    });
    expect(result.tailoring.prioritizedFacts).toHaveLength(0);
    expect(result.coverLetterBrief.evidenceToHighlight).toHaveLength(0);
  });
});
