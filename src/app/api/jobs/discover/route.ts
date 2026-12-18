import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { discoverArbeitnow, discoverAshby, discoverGreenhouse, discoverLever, discoverRemoteOk } from "@/lib/jobs/discovery";
import { enrichJobDescription } from "@/lib/jobs/enrich";
import { authRateKey, consumeAuthAttempt } from "@/lib/auth/rate-limit";

export const runtime = "nodejs";
const schema = z.object({ provider: z.enum(["GREENHOUSE", "LEVER", "ASHBY", "REMOTEOK", "ARBEITNOW"]), board: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/).optional() }).strict().superRefine((value,ctx)=>{ if (["GREENHOUSE","LEVER","ASHBY"].includes(value.provider) && !value.board) ctx.addIssue({code:"custom",path:["board"],message:"A board slug is required for this source."}); });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const membership = await prisma.workspaceMember.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, select: { workspaceId: true } });
  if (!membership) return NextResponse.json({ ok: true, jobs: [] });
  const jobs = await prisma.jobPosting.findMany({ where: { workspaceId: membership.workspaceId }, include: { requirements: true }, orderBy: [{ postedAt: "desc" }, { updatedAt: "desc" }], take: 150 });
  return NextResponse.json({ ok: true, jobs });
}

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 4096);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = schema.parse(body.value);
    if (!(await consumeAuthAttempt(authRateKey("job-discovery", user.id), 5, 60))) return NextResponse.json({ ok: false, error: "Job discovery limit reached. Try again in a minute." }, { status: 429 });
    const membership = await prisma.workspaceMember.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, select: { workspaceId: true } });
    if (!membership) return NextResponse.json({ ok: false, error: "Create a workspace before discovering jobs." }, { status: 409 });
    const discovered = input.provider === "GREENHOUSE" ? await discoverGreenhouse(input.board ?? "") : input.provider === "LEVER" ? await discoverLever(input.board ?? "") : input.provider === "ASHBY" ? await discoverAshby(input.board ?? "") : input.provider === "REMOTEOK" ? await discoverRemoteOk() : await discoverArbeitnow();
    const saved = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const job of discovered.slice(0, 250)) {
        const enriched = enrichJobDescription(job.description);
        const contentHash = createHash("sha256").update(enriched.descriptionText).digest("hex");
        const sourceKey = input.provider + ":" + job.externalId;
        const record = await tx.jobPosting.upsert({
          where: { workspaceId_source_sourceKey: { workspaceId: membership.workspaceId, source: "ATS_PROVIDER", sourceKey } },
          create: { workspaceId: membership.workspaceId, source: "ATS_PROVIDER", sourceKey, canonicalUrl: job.url, company: job.company, title: job.title, description: enriched.descriptionText, responsibilities: enriched.responsibilities, qualifications: enriched.qualifications, benefits: enriched.benefits, salaryMin: enriched.salaryMin ?? null, salaryMax: enriched.salaryMax ?? null, currency: enriched.currency ?? "INR", location: job.location, employmentType: enriched.employmentType, workMode: enriched.isRemote ? "Remote" : null, seniority: enriched.seniority, status: "ACTIVE", postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null, contentHash },
          update: { canonicalUrl: job.url, title: job.title, description: enriched.descriptionText, responsibilities: enriched.responsibilities, qualifications: enriched.qualifications, benefits: enriched.benefits, salaryMin: enriched.salaryMin ?? null, salaryMax: enriched.salaryMax ?? null, currency: enriched.currency ?? "INR", location: job.location, employmentType: enriched.employmentType, workMode: enriched.isRemote ? "Remote" : null, seniority: enriched.seniority, postedAt: job.postedAt && !Number.isNaN(job.postedAt.getTime()) ? job.postedAt : null, contentHash, status: "ACTIVE" },
        });
        await tx.jobRequirement.deleteMany({ where: { jobId: record.id } });
        if (enriched.requirements.length) await tx.jobRequirement.createMany({ data: enriched.requirements.map((item) => ({ ...item, jobId: record.id })) });
        count += 1;
      }
      return count;
    });
    return NextResponse.json({ ok: true, discovered: discovered.length, saved, provider: input.provider, board: input.board ?? null });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid discovery request.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Job discovery failed." }, { status: 502 });
  }
}