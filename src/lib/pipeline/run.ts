import type { DiscoveredJob } from "../jobs/discovery";
import { deduplicateJobs, type JobCandidate } from "../jobs/deduplicate";
import { inspectJobPosting } from "../security/posting-safety";
import { assessMatch, type CandidateProfile, type JobInput } from "../matching";

export type PipelineJob = DiscoveredJob & {
  requiredSkills?: string[]; preferredSkills?: string[]; minExperience?: number;
};
export type PipelineResult = {
  discovered: number; unique: number;
  jobs: Array<{
    job: PipelineJob; safety: ReturnType<typeof inspectJobPosting>;
    match: ReturnType<typeof assessMatch>; duplicateIds: string[];
  }>;
};

/** Deterministic discover → deduplicate → safety scan → explainable match pipeline. */
export function runCareerPipeline(
  jobs: PipelineJob[], profile: CandidateProfile,
): PipelineResult {
  const byId = new Map(jobs.map((job, index) => [
    job.externalId || `${job.source}-${index}`, job,
  ]));
  const candidates: JobCandidate[] = jobs.map((job, index) => ({
    id: job.externalId || `${job.source}-${index}`, company: job.company,
    title: job.title, location: job.location, url: job.url,
    postedAt: job.postedAt?.toISOString(),
  }));
  const groups = deduplicateJobs(candidates);
  const results = groups.flatMap((group) => {
    const job = byId.get(group.primary.id);
    if (!job) return [];
    const safety = inspectJobPosting(job.description);
    const matchInput: JobInput = {
      title: job.title, company: job.company, description: job.description,
      location: job.location, requiredSkills: job.requiredSkills ?? [],
      preferredSkills: job.preferredSkills ?? [], minExperience: job.minExperience,
    };
    return [{ job, safety, match: assessMatch(profile, matchInput), duplicateIds: group.duplicates }];
  });
  return { discovered: jobs.length, unique: results.length,
    jobs: results.sort((a, b) => b.match.score - a.match.score) };
}
