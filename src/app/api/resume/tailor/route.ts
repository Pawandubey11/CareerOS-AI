import { getCurrentUser } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTailoringPlan, resumeReviewReadiness } from "@/lib/resume/tailor";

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
  })).max(200),
  review: z.object({
    factualityPassed: z.boolean(),
    atsReviewed: z.boolean(),
    candidateApproved: z.boolean(),
  }).optional(),
});

export async function POST(request: Request) {
  
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
try {
    const input = schema.parse(await request.json());
    const plan = buildTailoringPlan(input);
    return NextResponse.json({
      ok: true,
      plan,
      readiness: input.review ? resumeReviewReadiness(input.review) : null,
      note: "This is a local evidence-prioritization draft. Review all content; no document is submitted or exported.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Invalid resume tailoring payload.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to create tailoring plan." }, { status: 400 });
  }
}
