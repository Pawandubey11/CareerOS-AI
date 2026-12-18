import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { authRateKey, consumeAuthAttempt } from "@/lib/auth/rate-limit";
import { discoverArbeitnow, discoverAshby, discoverGreenhouse, discoverLever, discoverRemoteOk, type DiscoveredJob } from "@/lib/jobs/discovery";
import { enrichJobDescription } from "@/lib/jobs/enrich";
import { discoveryBatchSchema } from "@/lib/jobs/discovery-batch";

export const runtime = "nodejs";

async function discover(provider: string, board?: string): Promise<DiscoveredJob[]> {
  if (provider === "GREENHOUSE") return discoverGreenhouse(board ?? "");
  if (provider === "LEVER") return discoverLever(board ?? "");
  if (provider === "ASHBY") return discoverAshby(board ?? "");
  if (provider === "REMOTEOK") return discoverRemoteOk();
  return discoverArbeitnow();
}

/** Discover and persist jobs from up to ten selected boards/feeds in one request. */
export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 8192);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });

  try {
    const input = discoveryBatchSchema.parse(body.value);
    if (!(await consumeAuthAttempt(authRateKey("job-discovery-batch", user.id), 2, 60))) {
      return NextResponse.json({ ok: false, error: "Batch discovery limit reached. Try again in a minute." }, { status: 429 });
    }
    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { workspaceId: true },
    });
    if (!membership) return NextResponse.json({ ok: false, error: "Create a workspace before discovering jobs." }, { status: 409 });

    const sourceResults: Array<{ provider: string; board: string | null; discovered: number; error?: string }> = [];
    const jobs: Array<{ provider: string; job: DiscoveredJob }> = [];
    for (const source of input.sources) {
      try {
        const found = await discover(source.provider, source.board);
        sourceResults.push({ provider: source.provider, board: source.board ?? null, discovered: found.length });
        for (const job of found.slice(0, 250)) jobs.push({ provider: source.provider, job });
      } catch (error) {
        sourceResults.push({
          provider: source.provider,
          board: source.board ?? null,
          discovered: 0,
          error: error instanceof Error ? error.message.slice(0, 240) : "Source discovery failed.",
        });
      }
    }

    const unique = new Map<string, { provider: string; job: DiscoveredJob }>();
    for (const item of jobs) unique.set(item.provider + ":" + item.job.externalId, item);
    const records = [...unique.values()].slice(0, 500);
    const saved = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const { provider, job } of records) {
        const enriched = enrichJobDescription(job.description);
        const contentHash = createHash("sha256").update(enriched.descriptionText).digest("hex");
        const sourceKey = provider + ":" + job.externalId;
        const record = await tx.jobPosting.upsert({
          where: { workspaceId_source_sourceKey: { workspaceId: membership.workspaceId, source: "ATS_PROVIDER", sourceKey } },
          create: {
            workspaceId: membership.workspaceId, source: "ATS_PROVIDER", sourceKey,
            canonicalUrl: job.url, company: job.company, title: job.title,
            description: enriched.descriptionText, responsibilities: enriched.responsibilities, qualifications: enriched.qualifications, benefits: enriched.benefits,
            salaryMin: enriched.salaryMin ?? null, salaryMax: enriched.salaryMax ?? null, currency: enriched.currency ?? "INR", location: job.location,
            employmentType: enriched.employmentType, workMode: enriched.isRemote ? "Remote" : null,
            seniority: enriched.seniority, status: "ACTIVE",
            postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null,
            contentHash,
          },
          update: {
            canonicalUrl: job.url, company: job.company, title: job.title,
            description: enriched.descriptionText, responsibilities: enriched.responsibilities, qualifications: enriched.qualifications, benefits: enriched.benefits,
            salaryMin: enriched.salaryMin ?? null, salaryMax: enriched.salaryMax ?? null, currency: enriched.currency ?? "INR", location: job.location,
            employmentType: enriched.employmentType, workMode: enriched.isRemote ? "Remote" : null,
            seniority: enriched.seniority, status: "ACTIVE",
            postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null,
            contentHash,
          },
        });
        await tx.jobRequirement.deleteMany({ where: { jobId: record.id } });
        if (enriched.requirements.length) {
          await tx.jobRequirement.createMany({ data: enriched.requirements.map((requirement) => ({ ...requirement, jobId: record.id })) });
        }
        count += 1;
      }
      return count;
    });

    return NextResponse.json({
      ok: true,
      requestedSources: input.sources.length,
      discovered: jobs.length,
      uniqueJobs: records.length,
      saved,
      sourceResults,
      partialFailure: sourceResults.some((result) => Boolean(result.error)),
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : "Batch job discovery failed.",
    }, { status: 400 });
  }
}
