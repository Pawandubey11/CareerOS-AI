import type { EnrichedRequirement } from "./enrich";

export type RequirementMatch = {
  requirement: EnrichedRequirement;
  matched: boolean;
  evidence: string[];
};

/** Advisory matching against user-supplied profile text; never treats a missing phrase as proof of lacking a skill. */
export function matchRequirements(requirements: EnrichedRequirement[], profileText: string) {
  const normalizedProfile = profileText.toLocaleLowerCase();
  const results: RequirementMatch[] = requirements.map((requirement) => {
    const label = requirement.label.toLocaleLowerCase().trim();
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matched = label.length > 0 && new RegExp("(^|[^a-z0-9+#])" + escaped + "([^a-z0-9+#]|$)", "i").test(normalizedProfile);
    return { requirement, matched, evidence: matched ? [requirement.label] : [] };
  });
  const totalWeight = results.reduce((sum, item) => sum + Math.max(1, item.requirement.importance), 0);
  const matchedWeight = results.filter((item) => item.matched).reduce((sum, item) => sum + Math.max(1, item.requirement.importance), 0);
  return {
    results,
    score: totalWeight === 0 ? null : Math.round((matchedWeight / totalWeight) * 100),
    matchedCount: results.filter((item) => item.matched).length,
    unmentionedCount: results.filter((item) => !item.matched).length,
    disclaimer: "Advisory keyword overlap only. Unmentioned requirements may still be satisfied; review the original posting and your actual experience.",
  };
}
