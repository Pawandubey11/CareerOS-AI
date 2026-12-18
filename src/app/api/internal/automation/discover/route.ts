import { timingSafeEqual, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { discoverArbeitnow, discoverAshby, discoverGreenhouse, discoverLever, discoverRemoteOk } from "@/lib/jobs/discovery";
import { enrichJobDescription } from "@/lib/jobs/enrich";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const expected = process.env.AUTOMATION_WORKER_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function discover(provider: string, board: string) {
  if (provider === "GREENHOUSE") return discoverGreenhouse(board);
  if (provider === "LEVER") return discoverLever(board);
  if (provider === "ASHBY") return discoverAshby(board);
  if (provider === "REMOTEOK") return discoverRemoteOk();
  return discoverArbeitnow();
}

/** Scheduled discovery for enabled per-user sources. A hard cap bounds each run. */
export async function POST(request: Request) {
  if (!process.env.AUTOMATION_WORKER_SECRET) {
    return NextResponse.json({ ok: false, error: "Automation worker is not configured." }, { status: 503 });
  }
  if (!authorized(request)) return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  const subscriptions = await prisma.jobSourceSubscription.findMany({
    where: { enabled: true },
    include: { user: { select: { memberships: { select: { workspaceId: true }, orderBy: { createdAt: "asc" } } } } },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  let totalDiscovered = 0;
  let totalSaved = 0;
  const results: Array<{ provider: string; board: string; discovered: number; saved: number; error?: string }> = [];

  for (const subscription of subscriptions) {
    if (totalSaved >= 500) break;
    const workspaceId = subscription.user.memberships[0]?.workspaceId;
    if (!workspaceId) {
      results.push({ provider: subscription.provider, board: subscription.board, discovered: 0, saved: 0, error: "No workspace is configured." });
      continue;
    }
    try {
      const jobs = await discover(subscription.provider, subscription.board);
      totalDiscovered += jobs.length;
      let saved = 0;
      for (const job of jobs.slice(0, Math.min(100, 500 - totalSaved))) {
        const enriched = enrichJobDescription(job.description);
        const contentHash = createHash("sha256").update(enriched.descriptionText).digest("hex");
        const sourceKey = subscription.provider + ":" + job.externalId;
        const record = await prisma.jobPosting.upsert({
          where: { workspaceId_source_sourceKey: { workspaceId, source: "ATS_PROVIDER", sourceKey } },
          create: {
            workspaceId, source: "ATS_PROVIDER", sourceKey,
            canonicalUrl: job.url, company: job.company, title: job.title,
            description: enriched.descriptionText,
            responsibilities: enriched.responsibilities,
            qualifications: enriched.qualifications,
            benefits: enriched.benefits,
            salaryMin: enriched.salaryMin ?? null,
            salaryMax: enriched.salaryMax ?? null,
            currency: enriched.currency ?? "INR",
            location: job.location,
            employmentType: enriched.employmentType,
            workMode: enriched.isRemote ? "Remote" : null,
            seniority: enriched.seniority,
            status: "ACTIVE",
            postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null,
            contentHash,
          },
          update: {
            canonicalUrl: job.url, company: job.company, title: job.title,
            description: enriched.descriptionText,
            responsibilities: enriched.responsibilities,
            qualifications: enriched.qualifications,
            benefits: enriched.benefits,
            salaryMin: enriched.salaryMin ?? null,
            salaryMax: enriched.salaryMax ?? null,
            currency: enriched.currency ?? "INR",
            location: job.location,
            employmentType: enriched.employmentType,
            workMode: enriched.isRemote ? "Remote" : null,
            seniority: enriched.seniority,
            status: "ACTIVE",
            postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null,
            contentHash,
          },
        });
        await prisma.jobRequirement.deleteMany({ where: { jobId: record.id } });
        if (enriched.requirements.length) {
          await prisma.jobRequirement.createMany({ data: enriched.requirements.map((requirement) => ({ ...requirement, jobId: record.id })) });
        }
        saved += 1;
        totalSaved += 1;
      }
      results.push({ provider: subscription.provider, board: subscription.board, discovered: jobs.length, saved });
    } catch (error) {
      results.push({
        provider: subscription.provider,
        board: subscription.board,
        discovered: 0,
        saved: 0,
        error: error instanceof Error ? error.message.slice(0, 240) : "Discovery failed.",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    subscriptions: subscriptions.length,
    totalDiscovered,
    totalSaved,
    results,
  });
}
