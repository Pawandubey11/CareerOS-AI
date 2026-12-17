import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  category: z.string().trim().min(1).max(80),
  value: z.record(z.string(), z.unknown()),
  sourceType: z.enum(["USER_INPUT", "RESUME", "DOCUMENT", "IMPORT"]).default("USER_INPUT"),
  sourceLabel: z.string().trim().max(200).optional(),
}).strict();

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const facts = await prisma.candidateFact.findMany({
    where: { userId: user.id, ...(category ? { category: category.slice(0, 80) } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ ok: true, facts });
}

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });

  const body = await readJsonBody(request, 32768);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  try {
    const input = schema.parse(body.value);
    const serialized = JSON.stringify(input.value);
    if (serialized.length > 20000) return NextResponse.json({ ok: false, error: "Fact value is too large." }, { status: 413 });
    const fact = await prisma.candidateFact.create({
      data: { userId: user.id, category: input.category, value: input.value as Prisma.InputJsonValue, sourceType: input.sourceType, sourceLabel: input.sourceLabel },
    });
    return NextResponse.json({ ok: true, fact }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid fact.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: "Unable to save fact." }, { status: 500 });
  }
}
