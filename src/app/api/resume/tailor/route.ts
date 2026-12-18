import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createAiProvider } from "@/lib/ai/provider";
import { generateAiResumeDraft } from "@/lib/resume/ai-tailor";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTailoringPlan, resumeReviewReadiness } from "@/lib/resume/tailor";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  targetRole: z.string().trim().min(1).max(160),
  jobDescription: z.string().max(12000),
  keywords: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
  facts: z.array(z.object({
    id: z.string().min(1).max(100),
    category: z.string().min(1).max(80),
    value: z.string().min(1).max(2000),
    verified: z.boolean(),
    sourceLabel: z.string().max(160).optional(),
  }).strict()).max(200),
  review: z.object({
    factualityPassed: z.boolean(),
    atsReviewed: z.boolean(),
    candidateApproved: z.boolean(),
  }).strict().optional(),
  aiConsent: z.boolean().default(false),
}).strict();

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  const body = await readJsonBody(request, 512 * 1024);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = schema.parse(body.value);
    const storedFacts = await prisma.candidateFact.findMany({
      where: { userId: user.id, verified: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: { id: true, category: true, value: true, verified: true, sourceLabel: true },
    });
    const verifiedFacts = storedFacts.map((fact) => ({
      id: fact.id, category: fact.category,
      value: typeof fact.value === "string" ? fact.value : JSON.stringify(fact.value),
      verified: fact.verified, sourceLabel: fact.sourceLabel ?? undefined,
    }));
    const plan = buildTailoringPlan({ ...input, facts: verifiedFacts });
    let aiDraft = null;
    if (input.aiConsent) {
      const provider = createAiProvider();
      if (!provider) return NextResponse.json({ ok: false, error: "Configure an AI provider before requesting AI tailoring." }, { status: 503 });
      aiDraft = await generateAiResumeDraft({
        provider,
        targetRole: input.targetRole,
        jobDescription: input.jobDescription,
        facts: verifiedFacts,
      });
    }
    return NextResponse.json({
      ok: true,
      plan,
      aiDraft,
      aiGenerated: Boolean(aiDraft),
      readiness: input.review ? resumeReviewReadiness(input.review) : null,
      note: input.aiConsent
        ? "AI received verified candidate facts and the selected job description. Check every cited claim before using it; no application is submitted."
        : "Local evidence-prioritization uses only facts marked verified in your account. Client-supplied facts are ignored; no external AI provider is contacted.",
      verifiedFactsUsed: verifiedFacts.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Invalid resume tailoring payload.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to create tailoring plan." }, { status: 400 });
  }
}
