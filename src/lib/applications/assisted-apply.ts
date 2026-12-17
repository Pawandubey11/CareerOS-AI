import { z } from "zod";

export const applicationChecklistSchema = z.object({
  resumeReviewed: z.boolean().default(false),
  coverLetterReviewed: z.boolean().default(false),
  answersReviewed: z.boolean().default(false),
  recipientAndRoleVerified: z.boolean().default(false),
  candidateApproved: z.boolean().default(false),
});
export type ApplicationChecklist = z.infer<typeof applicationChecklistSchema>;

/** A submission may proceed only after a person has reviewed and approved every item. */
export function canSubmitApplication(input: ApplicationChecklist): boolean {
  const checklist = applicationChecklistSchema.parse(input);
  return Object.values(checklist).every(Boolean);
}

export function submissionReadiness(input: ApplicationChecklist) {
  const checklist = applicationChecklistSchema.parse(input);
  const labels: Record<keyof ApplicationChecklist, string> = {
    resumeReviewed: "Review the final resume",
    coverLetterReviewed: "Review the cover letter",
    answersReviewed: "Review all application answers",
    recipientAndRoleVerified: "Verify the employer and role",
    candidateApproved: "Give explicit approval to submit",
  };
  const missing = (Object.keys(checklist) as (keyof ApplicationChecklist)[])
    .filter((key) => !checklist[key]).map((key) => labels[key]);
  return { ready: missing.length === 0, missing };
}
