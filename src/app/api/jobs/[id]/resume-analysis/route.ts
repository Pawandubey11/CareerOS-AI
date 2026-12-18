import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { analyzeAts } from "@/lib/resume/ats-check";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const job = await prisma.jobPosting.findFirst({
    where: { id, workspace: { members: { some: { userId: user.id } } } },
    select: { id: true, title: true, company: true, description: true, canonicalUrl: true },
  });
  if (!job) return NextResponse.json({ ok: false, error: "Job not found in your workspace." }, { status: 404 });
  const resume = await prisma.careerDocument.findFirst({
    where: { userId: user.id, kind: "RESUME", contentText: { not: null } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, contentText: true, updatedAt: true },
  });
  if (!resume?.contentText?.trim()) {
    return NextResponse.json({ ok: false, error: "No saved resume text found. Upload or build your base resume first." }, { status: 409 });
  }
  const analysis = analyzeAts(resume.contentText, job.description);
  return NextResponse.json({
    ok: true,
    job: { id: job.id, title: job.title, company: job.company, applyUrl: job.canonicalUrl },
    resume: { id: resume.id, title: resume.title, updatedAt: resume.updatedAt },
    ats: analysis,
    note: "This is a local, text-based advisory check against the saved job description. It is not an employer ATS score, and missing phrases must not be added unless accurate.",
  });
}
