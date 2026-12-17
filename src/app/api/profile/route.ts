import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({ name: z.string().trim().min(1).max(100).nullable() }).strict();

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const [profile, facts, memberships] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { id: true, email: true, name: true, createdAt: true } }),
    prisma.candidateFact.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, take: 100 }),
    prisma.workspaceMember.findMany({ where: { userId: user.id }, select: { role: true, workspace: { select: { id: true, name: true } } } }),
  ]);
  return NextResponse.json({ ok: true, profile, facts, workspaces: memberships.map((m) => ({ ...m.workspace, role: m.role })) });
}

export async function PATCH(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });

  const body = await readJsonBody(request, 4096);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  try {
    const input = schema.parse(body.value);
    const profile = await prisma.user.update({ where: { id: user.id }, data: { name: input.name }, select: { id: true, email: true, name: true, updatedAt: true } });
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid profile details.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: "Unable to update profile." }, { status: 500 });
  }
}
