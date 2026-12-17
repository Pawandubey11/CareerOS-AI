import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  category: z.string().trim().min(1).max(80).optional(),
  value: z.record(z.string(), z.unknown()).optional(),
  sourceLabel: z.string().trim().max(200).nullable().optional(),
  verified: z.boolean().optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "At least one field is required.");

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });

  const body = await readJsonBody(request, 32768);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  try {
    const { id } = await context.params;
    const input = schema.parse(body.value);
    const existing = await prisma.candidateFact.findFirst({ where: { id, userId: user.id }, select: { id: true } });
    if (!existing) return NextResponse.json({ ok: false, error: "Fact not found." }, { status: 404 });
    const fact = await prisma.candidateFact.update({
      where: { id: existing.id },
      data: {
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.value !== undefined ? { value: input.value as Prisma.InputJsonValue } : {}),
        ...(input.sourceLabel !== undefined ? { sourceLabel: input.sourceLabel } : {}),
        ...(input.verified !== undefined ? { verified: input.verified, verifiedAt: input.verified ? new Date() : null } : {}),
      },
    });
    return NextResponse.json({ ok: true, fact });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid fact update.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: "Unable to update fact." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const result = await prisma.candidateFact.deleteMany({ where: { id, userId: user.id } });
  if (result.count === 0) return NextResponse.json({ ok: false, error: "Fact not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
