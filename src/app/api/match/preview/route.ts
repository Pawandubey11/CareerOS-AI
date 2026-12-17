import { getCurrentUser } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assessMatch } from "@/lib/matching/unified";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const input = z.object({
  profile: z.object({
    skills: z.array(z.string().min(1).max(60)).max(50),
    yearsExperience: z.number().min(0).max(60),
    preferredLocations: z.array(z.string().max(80)).max(20),
    education: z.string().max(500).optional(),
    skillEvidence: z.record(z.string(), z.array(z.string().max(500)).max(50)).optional(),
    seniority: z.string().max(40).optional(),
    completeness: z.number().min(0).max(1).optional(),
  }).strict(),
  job: z.object({
    title: z.string().min(1).max(120),
    company: z.string().min(1).max(120),
    description: z.string().max(12000),
    location: z.string().max(120).optional(),
    requiredSkills: z.array(z.string().min(1).max(60)).max(40),
    preferredSkills: z.array(z.string().max(60)).max(40).optional(),
    mustHaveSkills: z.array(z.string().max(60)).max(40).optional(),
    minExperience: z.number().min(0).max(60).optional(),
    maxExperience: z.number().min(0).max(60).optional(),
    seniority: z.string().max(40).optional(),
    remoteType: z.enum(["remote", "hybrid", "onsite"]).optional(),
  }).strict(),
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

  const body = await readJsonBody(request, 64 * 1024);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const parsed = input.parse(body.value);
    const result = assessMatch(parsed.profile, parsed.job);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Invalid profile or job data.", issues: error.issues.map((issue) => ({ path: issue.path, message: issue.message })) }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to assess this match." }, { status: 400 });
  }
}
