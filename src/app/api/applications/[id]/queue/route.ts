import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest } from "@/lib/auth/request";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

/** Enqueue one idempotent application-preparation task for the signed-in owner. */
export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const application = await prisma.application.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!application) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404 });
  const recent = await prisma.backgroundTask.findMany({
    where: { taskType: "APPLICATION_PREPARE" },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const tasks = recent.filter((task) => {
    const payload = task.payload as { applicationId?: string; userId?: string };
    return payload.applicationId === id && payload.userId === user.id;
  }).slice(0, 10).map((task) => {
    const payload = task.payload as { result?: unknown; lastError?: string };
    return {
      id: task.id,
      status: task.status,
      attempts: task.attempts,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
      result: payload.result ?? null,
      error: payload.lastError ?? null,
    };
  });
  return NextResponse.json({ ok: true, tasks });
}

export async function POST(request: Request, context: RouteContext) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  try {
    const { id } = await context.params;
    const application = await prisma.application.findFirst({
      where: { id, userId: user.id },
      select: { id: true, updatedAt: true },
    });
    if (!application) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404 });

    const revision = application.updatedAt.toISOString();
    const idempotencyKey = createHash("sha256")
      .update(["application-prepare", user.id, application.id, revision].join(":"))
      .digest("hex");
    const existing = await prisma.backgroundTask.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return NextResponse.json({ ok: true, task: { id: existing.id, status: existing.status, attempts: existing.attempts }, reused: true }, { status: 200 });
    }
    const task = await prisma.backgroundTask.create({
      data: {
        taskType: "APPLICATION_PREPARE",
        idempotencyKey,
        payload: { applicationId: application.id, userId: user.id, revision },
      },
    });
    return NextResponse.json({ ok: true, task: { id: task.id, status: task.status, attempts: task.attempts }, reused: false }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to queue application preparation." }, { status: 500 });
  }
}
