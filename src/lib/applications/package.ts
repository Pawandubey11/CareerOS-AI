import { buildTailoringPlan, type TailoringPlan } from "@/lib/resume/tailor";

export type ApplicationFact = {
  id: string;
  category: string;
  value: string;
  verified: boolean;
  sourceLabel?: string;
};

export type ApplicationPackageInput = {
  company: string;
  roleTitle: string;
  jobUrl: string;
  jobDescription: string;
  facts: ApplicationFact[];
};

export type ApplicationPackage = {
  company: string;
  roleTitle: string;
  employerUrl: string;
  tailoring: TailoringPlan;
  coverLetterBrief: {
    opening: string;
    evidenceToHighlight: Array<{ factId: string; category: string; evidence: string }>;
    jobNeedsToAddress: string[];
    closing: string;
  };
  checklist: string[];
  submissionMode: "CANDIDATE_CONFIRMED";
};

/**
 * Creates a grounded application preparation package from the stored job and
 * candidate evidence. This deliberately prepares; it never submits externally.
 */
export function buildApplicationPackage(input: ApplicationPackageInput): ApplicationPackage {
  const company = input.company.trim();
  const roleTitle = input.roleTitle.trim();
  const jobUrl = new URL(input.jobUrl);
  if (jobUrl.protocol !== "https:" || jobUrl.username || jobUrl.password) {
    throw new Error("Employer application links must be public HTTPS URLs.");
  }
  const facts = input.facts.filter((fact) => fact.verified && fact.value.trim().length > 0);
  const tailoring = buildTailoringPlan({
    targetRole: roleTitle,
    jobDescription: input.jobDescription.slice(0, 12000),
    facts: facts.map((fact) => ({ ...fact, value: fact.value.trim() })),
  });

  return {
    company,
    roleTitle,
    employerUrl: jobUrl.toString(),
    tailoring,
    coverLetterBrief: {
      opening: `Draft an introduction for the ${roleTitle} role at ${company}, using only verified candidate evidence.`,
      evidenceToHighlight: tailoring.prioritizedFacts.slice(0, 6).map((fact) => ({
        factId: fact.factId,
        category: fact.category,
        evidence: fact.text,
      })),
      jobNeedsToAddress: tailoring.uncoveredKeywords.slice(0, 20),
      closing: "Close professionally and invite the employer to discuss the candidate's verified experience.",
    },
    checklist: [
      "Verify the employer, job posting, location and eligibility requirements.",
      "Review every resume edit against its cited candidate fact.",
      "Resolve unsupported claims and review the ATS structure.",
      "Review the complete cover letter and every application answer.",
      "Confirm all declarations and attachments are accurate.",
      "Candidate must personally approve and complete the employer's final submission.",
    ],
    submissionMode: "CANDIDATE_CONFIRMED",
  };
}
