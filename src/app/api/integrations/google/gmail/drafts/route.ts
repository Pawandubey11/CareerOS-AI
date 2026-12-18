import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { googleApiFetch } from "@/lib/integrations/google";
import { encodeGmailDraft, gmailDraftSchema } from "@/lib/integrations/gmail-draft";
import { z } from "zod";

export const runtime = "nodejs";

/** Create a Gmail draft only. There is intentionally no send endpoint. */
export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 16384);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });

  try {
    const input = gmailDraftSchema.parse(body.value);
    const raw = encodeGmailDraft(input);
    const response = await googleApiFetch(user.id, "https://www.googleapis.com/gmail/v1/users/me/drafts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: { raw } }),
    });
    if (!response.ok) return NextResponse.json({ ok: false, error: "Gmail could not create the draft." }, { status: response.status });
    const draft = z.object({ id: z.string(), message: z.object({ id: z.string(), threadId: z.string() }).optional() }).parse(await response.json());
    return NextResponse.json({ ok: true, draftId: draft.id, threadId: draft.message?.threadId ?? null, sent: false }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid email draft.", issues: error.issues }, { status: 400 });
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to create Gmail draft." }, { status: 502 });
  }
}
