import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { googleApiFetch } from "@/lib/integrations/google";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

/** Add the next upcoming, unlinked interview to the signed-in user's Google Calendar. */
export async function POST(request: Request, context: Context) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const application = await prisma.application.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      company: true,
      roleTitle: true,
      jobUrl: true,
      interviews: {
        where: { scheduledAt: { gte: new Date() } },
        orderBy: { scheduledAt: "asc" },
        take: 1,
      },
    },
  });
  if (!application) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404 });
  const interview = application.interviews[0];
  if (!interview?.scheduledAt) return NextResponse.json({ ok: false, error: "No upcoming scheduled interview was found." }, { status: 409 });
  if (interview.googleEventId) {
    return NextResponse.json({ ok: true, alreadyLinked: true, event: { id: interview.googleEventId, url: interview.googleEventUrl } });
  }

  try {
    const start = interview.scheduledAt;
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const response = await googleApiFetch(user.id, "https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        summary: `${interview.type} interview — ${application.roleTitle} at ${application.company}`,
        description: [
          "CareerOS application interview",
          application.jobUrl ? "Job posting: " + application.jobUrl : "",
          interview.notes ?? "",
        ].filter(Boolean).join("\n\n"),
        location: interview.location ?? undefined,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
      }),
    });
    if (!response.ok) return NextResponse.json({ ok: false, error: "Google Calendar could not create the interview event." }, { status: response.status });
    const event = await response.json() as { id: string; htmlLink?: string };
    await prisma.interview.update({
      where: { id: interview.id },
      data: { googleEventId: event.id, googleEventUrl: event.htmlLink ?? null },
    });
    return NextResponse.json({ ok: true, alreadyLinked: false, event: { id: event.id, url: event.htmlLink ?? null } }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to sync interview to Google Calendar." }, { status: 502 });
  }
}
