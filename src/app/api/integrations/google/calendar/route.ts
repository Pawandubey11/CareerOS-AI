import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { googleApiFetch } from "@/lib/integrations/google";

export const runtime = "nodejs";
const eventSchema = z.object({
  summary: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional(),
  location: z.string().max(500).optional(),
  start: z.string().datetime(),
  end: z.string().datetime(),
}).strict().refine((event) => new Date(event.end) > new Date(event.start), {
  message: "Event end must be after start.",
  path: ["end"],
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  try {
    const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
    url.searchParams.set("timeMin", new Date().toISOString());
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("singleEvents", "true");
    url.searchParams.set("orderBy", "startTime");
    const response = await googleApiFetch(user.id, url.toString());
    if (!response.ok) return NextResponse.json({ ok: false, error: "Unable to read Google Calendar events." }, { status: response.status });
    const data = await response.json() as { items?: Array<{ id: string; summary?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string }; htmlLink?: string }> };
    return NextResponse.json({ ok: true, events: (data.items ?? []).map((event) => ({
      id: event.id,
      summary: event.summary ?? "(No title)",
      start: event.start?.dateTime ?? event.start?.date ?? null,
      end: event.end?.dateTime ?? event.end?.date ?? null,
      url: event.htmlLink ?? null,
    })) });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Calendar integration failed." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 8192);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const event = eventSchema.parse(body.value);
    const response = await googleApiFetch(user.id, "https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        summary: event.summary,
        description: event.description,
        location: event.location,
        start: { dateTime: event.start },
        end: { dateTime: event.end },
      }),
    });
    if (!response.ok) return NextResponse.json({ ok: false, error: "Google Calendar could not create the event." }, { status: response.status });
    const created = await response.json() as { id: string; htmlLink?: string };
    return NextResponse.json({ ok: true, event: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to create calendar event." }, { status: 400 });
  }
}
