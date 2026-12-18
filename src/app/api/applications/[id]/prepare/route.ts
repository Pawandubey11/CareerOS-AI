import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest } from "@/lib/auth/request";
import { buildApplicationPackage } from "@/lib/applications/package";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function factValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "";
  return JSON.stringify(value);
}

/** Prepare a tailored application packet for review; never submits to an employer. */
export async function POST(request: Request, context: RouteContext) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  try {
    const { id } = await context.params;
    const application = await prisma.application.findFirst({
      where: { id, userId: user.id },
      include: { job: true },
    });
    if (!application) {
      return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404 });
    }
    const jobUrl = application.jobUrl ?? application.job?.canonicalUrl;
    if (!jobUrl) {
      return NextResponse.json({ ok: false, error: "An employer application URL is required before preparation." }, { status: 409 });
    }
    const facts = await prisma.candidateFact.findMany({
      where: { userId: user.id, verified: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: { id: true, category: true, value: true, verified: true, sourceLabel: true },
    });
    const packet = buildApplicationPackage({
      company: application.company,
      roleTitle: application.roleTitle,
      jobUrl,
      jobDescription: application.job?.description ?? "",
      facts: facts.map((fact) => ({
        id: fact.id,
        category: fact.category,
        value: factValue(fact.value),
        verified: fact.verified,
        sourceLabel: fact.sourceLabel ?? undefined,
      })),
    });
    return NextResponse.json({
      ok: true,
      applicationId: application.id,
      packet,
      note: "Preparation only. Review all claims and complete the employer's final submission yourself.",
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : "Unable to prepare this application.",
    }, { status: 400 });
  }
}
