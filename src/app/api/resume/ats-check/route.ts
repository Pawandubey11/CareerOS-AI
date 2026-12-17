import { getCurrentUser } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeAts } from "@/lib/resume/ats-check";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  text: z.string().min(1).max(40000),
  jobDescription: z.string().max(12000).optional(),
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
    const parsed = schema.parse(body.value);
    return NextResponse.json({ ok: true, ...analyzeAts(parsed.text, parsed.jobDescription) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Resume text must be under 40,000 characters and job description under 12,000 characters.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to check resume." }, { status: 400 });
  }
}
