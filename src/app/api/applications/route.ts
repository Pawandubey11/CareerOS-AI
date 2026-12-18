import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  jobId: z.string().min(1).max(100).optional(),
  company: z.string().trim().min(1).max(160),
  roleTitle: z.string().trim().min(1).max(180),
  jobUrl: z.string().trim().url().max(2048).optional(),
  status: z.enum(["SAVED", "PLANNING", "APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN"]).default("SAVED"),
  notes: z.string().max(10000).optional(),
}).strict();

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const applications = await prisma.application.findMany({
    where: { userId: user.id },
    include: { events: { orderBy: { occurredAt: "desc" }, take: 20 }, interviews: { orderBy: { scheduledAt: "asc" } }, job: true },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ ok: true, applications });
}

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 16384);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });

  try {
    const input = schema.parse(body.value);
    const linkedJob = input.jobId ? await prisma.jobPosting.findFirst({
      where: { id: input.jobId, workspace: { members: { some: { userId: user.id } } } },
      select: { id: true, company: true, title: true, canonicalUrl: true },
    }) : null;
    if (input.jobId && !linkedJob) {
      return NextResponse.json({ ok: false, error: "Job not found in your workspace." }, { status: 404 });
    }

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          userId: user.id,
          jobId: linkedJob?.id,
          company: linkedJob?.company ?? input.company,
          roleTitle: linkedJob?.title ?? input.roleTitle,
          jobUrl: input.jobUrl ?? linkedJob?.canonicalUrl ?? undefined,
          status: input.status,
          notes: input.notes,
        },
      });
      await tx.applicationEvent.create({
        data: { applicationId: created.id, fromStatus: null, toStatus: created.status, note: "Application created" },
      });
      return created;
    });
    return NextResponse.json({ ok: true, application }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Invalid application.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to create application." }, { status: 500 });
  }
}
