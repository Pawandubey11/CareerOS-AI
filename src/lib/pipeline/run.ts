import type { DiscoveredJob } from "../jobs/discovery";
import { deduplicateJobs } from "../jobs/deduplicate";
import { inspectPostingSafety } from "../security/posting-safety";
import { assessMatch, type CandidateProfile, type JobInput } from "../matching";

export type PipelineJob = DiscoveredJob & {
  requiredSkills?: string[]; preferredSkills?: string[]; minExperience?: number;
};
export type PipelineResult = {
  discovered: number; unique: number;
  jobs: Array<{
    job: PipelineJob; safety: ReturnType<typeof inspectPostingSafety>;
    match: ReturnType<typeof assessMatch>;
  }>;
};

/** Deterministic discover → deduplicate → safety scan → explainable match pipeline. */
export function runCareerPipeline(
  jobs: PipelineJob[], profile: CandidateProfile,
): PipelineResult {
  const unique = deduplicateJobs(jobs);
  const results = unique.map((job) => {
    const safety = inspectPostingSafety(job.description);
    const matchInput: JobInput = {
      title: job.title, company: job.company, description: job.description,
      location: job.location, requiredSkills: job.requiredSkills ?? [],
      preferredSkills: job.preferredSkills ?? [], minExperience: job.minExperience,
    };
    return { job, safety, match: assessMatch(profile, matchInput) };
  });
  return {
    discovered: jobs.length, unique: unique.length,
    jobs: results.sort((a, b) => b.match.score - a.match.score),
  };
}
