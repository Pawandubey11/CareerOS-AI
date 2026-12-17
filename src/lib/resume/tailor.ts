import type { ResumeFact } from "./generate";

export type TailoredFact = { factId: string; category: string; text: string; matchedKeywords: string[] };
export type TailoringPlan = {
  targetRole: string;
  prioritizedFacts: TailoredFact[];
  coveredKeywords: string[];
  uncoveredKeywords: string[];
  guardrails: string[];
};

/**
 * Evidence-first tailoring: prioritizes existing verified facts by exact
 * keyword overlap. It never creates bullets or adds a skill absent from facts.
 */
export function buildTailoringPlan(input: {
  targetRole: string;
  jobDescription: string;
  facts: ResumeFact[];
  keywords?: string[];
}): TailoringPlan {
  const verified = input.facts.filter((fact) => fact.verified);
  const requested = [...new Set((input.keywords ?? input.jobDescription.match(/[A-Za-z][A-Za-z+#.]{2,}/g) ?? [])
    .map((word) => word.trim().toLowerCase()).filter((word) => word.length > 2))];
  const rows = verified.map((fact) => {
    const text = fact.value.trim();
    const lower = text.toLowerCase();
    const matchedKeywords = requested.filter((keyword) => lower.includes(keyword));
    return { factId: fact.id, category: fact.category, text, matchedKeywords };
  }).sort((a, b) => b.matchedKeywords.length - a.matchedKeywords.length);
  const covered = new Set(rows.flatMap((row) => row.matchedKeywords));
  return {
    targetRole: input.targetRole.trim(),
    prioritizedFacts: rows,
    coveredKeywords: [...covered],
    uncoveredKeywords: requested.filter((keyword) => !covered.has(keyword)),
    guardrails: [
      "Only verified candidate facts are included.",
      "Uncovered job keywords are suggestions for human review, not claims to add.",
      "Do not invent metrics, dates, employers, qualifications, or skills.",
      "Review every edited bullet and run the factuality audit before export.",
    ],
  };
}

export function resumeReviewReadiness(input: {
  factualityPassed: boolean;
  atsReviewed: boolean;
  candidateApproved: boolean;
}) {
  const missing: string[] = [];
  if (!input.factualityPassed) missing.push("Resolve unsupported or uncited claims.");
  if (!input.atsReviewed) missing.push("Review the ATS structure report.");
  if (!input.candidateApproved) missing.push("Obtain candidate approval for the final document.");
  return { ready: missing.length === 0, missing };
}
