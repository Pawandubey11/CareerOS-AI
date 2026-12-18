import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildApplicationPackage } from "@/lib/applications/package";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const expected = process.env.AUTOMATION_WORKER_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

function jsonText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "";
  return JSON.stringify(value);
}

/**
 * Small pull worker for the existing BackgroundTask table. Deploy as a
 * separately scheduled POST with AUTOMATION_WORKER_SECRET; never expose it
 * without the shared secret. Retries are bounded and idempotent.
 */
export async function POST(request: Request) {
  if (!process.env.AUTOMATION_WORKER_SECRET) {
    return NextResponse.json({ ok: false, error: "Automation worker is not configured." }, { status: 503 });
  }
  if (!authorized(request)) return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });

  const now = new Date();
  const tasks = await prisma.backgroundTask.findMany({
    where: { taskType: "APPLICATION_PREPARE", status: "PENDING", runAt: { lte: now }, attempts: { lt: 3 } },
    orderBy: { createdAt: "asc" },
    take: 5,
  });

  let completed = 0;
  let retried = 0;
  let failed = 0;
  for (const task of tasks) {
    const claim = await prisma.backgroundTask.updateMany({
      where: { id: task.id, status: "PENDING", attempts: task.attempts },
      data: { status: "PROCESSING", attempts: { increment: 1 } },
    });
    if (claim.count !== 1) continue;

    const claimedAttempt = task.attempts + 1;
    try {
      const payload = task.payload as { applicationId?: string; userId?: string };
      if (!payload.applicationId || !payload.userId) throw new Error("Task payload is incomplete.");
      const application = await prisma.application.findFirst({
        where: { id: payload.applicationId, userId: payload.userId },
        include: { job: true },
      });
      if (!application) throw new Error("Application no longer exists or is not owned by this user.");
      const employerUrl = application.jobUrl ?? application.job?.canonicalUrl;
      if (!employerUrl) throw new Error("Employer application URL is missing.");
      const facts = await prisma.candidateFact.findMany({
        where: { userId: payload.userId, verified: true },
        orderBy: { updatedAt: "desc" },
        take: 200,
        select: { id: true, category: true, value: true, verified: true, sourceLabel: true },
      });
      const packet = buildApplicationPackage({
        company: application.company,
        roleTitle: application.roleTitle,
        jobUrl: employerUrl,
        jobDescription: application.job?.description ?? "",
        facts: facts.map((fact) => ({
          id: fact.id,
          category: fact.category,
          value: jsonText(fact.value),
          verified: fact.verified,
          sourceLabel: fact.sourceLabel ?? undefined,
        })),
      });
      await prisma.backgroundTask.update({
        where: { id: task.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          payload: { ...payload, result: packet },
        },
      });
      completed += 1;
    } catch (error) {
      const terminal = claimedAttempt >= 3;
      await prisma.backgroundTask.update({
        where: { id: task.id },
        data: {
          status: terminal ? "FAILED" : "PENDING",
          runAt: new Date(Date.now() + claimedAttempt * 60_000),
          payload: {
            ...(task.payload as Record<string, unknown>),
            lastError: error instanceof Error ? error.message.slice(0, 300) : "Preparation failed.",
          },
        },
      });
      if (terminal) failed += 1;
      else retried += 1;
    }
  }

  return NextResponse.json({ ok: true, examined: tasks.length, completed, retried, failed });
}
