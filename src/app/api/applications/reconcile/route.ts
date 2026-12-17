import { getCurrentUser } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { APPLICATION_STAGES } from "@/lib/applications/status";
import { reconcileApplicationEvents } from "@/lib/applications/reconcile";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const stage = z.enum(APPLICATION_STAGES);
const schema = z.object({
  currentStatus: stage,
  alreadyProcessedKeys: z.array(z.string().max(500)).max(2000).optional(),
  events: z.array(z.object({
    externalId: z.string().max(200).optional(),
    fromStatus: stage.optional(),
    toStatus: stage,
    occurredAt: z.string().max(100),
    note: z.string().max(1000).optional(),
  })).max(500),
}).strict();

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  }

  const body = await readJsonBody(request, 256 * 1024);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });

  try {
    const input = schema.parse(body.value);
    const result = reconcileApplicationEvents(
      input.currentStatus,
      input.events,
      input.alreadyProcessedKeys ?? [],
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Invalid reconciliation payload.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Unable to reconcile application events." }, { status: 400 });
  }
}
