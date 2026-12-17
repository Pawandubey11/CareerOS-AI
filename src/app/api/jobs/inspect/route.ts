import { getCurrentUser } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { inspectJobPosting } from "@/lib/security/posting-safety";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({ description: z.string().min(1).max(30000) }).strict();

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  const body = await readJsonBody(request, 40 * 1024);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = schema.parse(body.value);
    return NextResponse.json({ ok: true, ...inspectJobPosting(input.description) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Description must be between 1 and 30,000 characters.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to inspect posting." }, { status: 400 });
  }
}
