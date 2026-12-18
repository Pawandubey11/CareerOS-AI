import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

export const runtime = "nodejs";
const schema = z.object({
  fullName: z.string().max(200).optional(),
  email: z.string().max(320).optional(),
  phone: z.string().max(80).optional(),
  location: z.string().max(300).optional(),
  links: z.string().max(2000).optional(),
  summary: z.string().max(20000).optional(),
  skills: z.string().max(20000).optional(),
  experience: z.string().max(30000).optional(),
  education: z.string().max(20000).optional(),
  projects: z.string().max(30000).optional(),
  certifications: z.string().max(20000).optional(),
  achievements: z.string().max(20000).optional(),
  languages: z.string().max(5000).optional(),
}).strict();

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 128 * 1024);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const { id } = await context.params;
    const document = await prisma.careerDocument.findFirst({ where: { id, userId: user.id, kind: "RESUME" }, select: { id: true } });
    if (!document) return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
    const input = schema.parse(body.value);
    const sourceLabel = "Resume import " + document.id;
    const rows = [
      ["identity", input.fullName ? { text: input.fullName } : null],
      ["contact", [input.email, input.phone, input.location, input.links].filter(Boolean).length ? { text: [input.email, input.phone, input.location, input.links].filter(Boolean).join("\n") } : null],
      ["summary", input.summary ? { text: input.summary } : null],
      ["skill", input.skills ? { text: input.skills } : null],
      ["experience", input.experience ? { text: input.experience } : null],
      ["education", input.education ? { text: input.education } : null],
      ["project", input.projects ? { text: input.projects } : null],
      ["certification", input.certifications ? { text: input.certifications } : null],
      ["achievement", input.achievements ? { text: input.achievements } : null],
      ["language", input.languages ? { text: input.languages } : null],
    ] as const;
    const data = rows.filter((row) => row[1] !== null).map(([category, value]) => ({
      userId: user.id, category, value: value!, sourceType: "RESUME" as const, sourceLabel, verified: false,
    }));
    if (!data.length) return NextResponse.json({ ok: false, error: "No resume fields contain data to import." }, { status: 400 });
    const result = await prisma.$transaction(async (tx) => {
      await tx.candidateFact.deleteMany({ where: { userId: user.id, sourceLabel } });
      await tx.candidateFact.createMany({ data });
      return tx.candidateFact.count({ where: { userId: user.id, sourceLabel } });
    });
    return NextResponse.json({
      ok: true, imported: result, verified: false,
      message: "Imported as unverified resume facts. Review each item in My Profile and mark it verified only after checking the original resume.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid resume fields.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: "Unable to import resume facts." }, { status: 500 });
  }
}
