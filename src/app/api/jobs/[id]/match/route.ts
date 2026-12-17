import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { matchRequirements } from "@/lib/jobs/match";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const job = await prisma.jobPosting.findFirst({
    where: { id, workspace: { members: { some: { userId: user.id } } } },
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
  if (!job) return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404 });

  const facts = await prisma.candidateFact.findMany({
    where: { userId: user.id },
    select: { value: true, category: true, verified: true },
    take: 500,
  });
  const profileText = facts.map((fact) => {
    const value = typeof fact.value === "string" ? fact.value : JSON.stringify(fact.value);
    return [fact.category, value].join(": ");
  }).join("\n");
  const assessment = matchRequirements(job.requirements, profileText);
  return NextResponse.json({
    ok: true,
    job: { id: job.id, company: job.company, title: job.title },
    assessment,
    profileFactsUsed: facts.length,
    note: "Matching is local to CareerOS and uses profile facts you entered. It does not send your profile to an AI provider.",
  });
}
