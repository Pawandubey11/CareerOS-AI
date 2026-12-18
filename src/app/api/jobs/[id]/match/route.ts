import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { matchRequirements } from "@/lib/jobs/match";

type Context = { params: Promise<{ id: string }> };

async function assess(userId: string, jobId: string) {
  const job = await prisma.jobPosting.findFirst({
    where: { id: jobId, workspace: { members: { some: { userId } } } },
    select: {
      id: true,
      company: true,
      title: true,
      requirements: {
        select: { label: true, category: true, required: true, importance: true },
        orderBy: { importance: "desc" },
      },
    },
  });
  if (!job) return null;

  const facts = await prisma.candidateFact.findMany({
    where: { userId, verified: true },
    select: { value: true, category: true },
    take: 500,
  });
  const profileText = facts.map((fact) => {
    const value = typeof fact.value === "string" ? fact.value : JSON.stringify(fact.value);
    return [fact.category, value].join(": ");
  }).join("\n");
  return {
    job: { id: job.id, company: job.company, title: job.title },
    assessment: matchRequirements(job.requirements, profileText),
    profileFactsUsed: facts.length,
  };
}

export async function GET(_request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const result = await assess(user.id, id);
  if (!result) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404 });
  return NextResponse.json({
    ok: true,
    ...result,
    note: "Matching uses verified profile facts and local keyword overlap. It does not send candidate data to an AI provider.",
  });
}

export async function POST(request: Request, context: Context) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const result = await assess(user.id, id);
  if (!result) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404 });

  const score = result.assessment.score ?? 0;
  await prisma.matchAssessment.upsert({
    where: { userId_jobId: { userId: user.id, jobId: id } },
    create: {
      userId: user.id,
      jobId: id,
      score,
      explanation: result.assessment,
    },
    update: {
      score,
      explanation: result.assessment,
      assessedAt: new Date(),
    },
  });
  return NextResponse.json({
    ok: true,
    ...result,
    persisted: true,
    note: "The advisory match score is saved to your account. Unmentioned requirements are not proof that you lack a skill.",
  });
}
