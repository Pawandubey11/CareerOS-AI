import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { googleApiFetch } from "@/lib/integrations/google";
import { z } from "zod";

export const runtime = "nodejs";
const listSchema = z.object({ messages: z.array(z.object({ id: z.string(), threadId: z.string() })).default([]) });
const messageSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  snippet: z.string().optional(),
  internalDate: z.string().optional(),
  payload: z.object({ headers: z.array(z.object({ name: z.string(), value: z.string() })).default([]) }).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  try {
    const listUrl = new URL("https://www.googleapis.com/gmail/v1/users/me/messages");
    listUrl.searchParams.set("maxResults", "25");
    listUrl.searchParams.set("q", "newer_than:90d");
    const listResponse = await googleApiFetch(user.id, listUrl.toString());
    if (!listResponse.ok) return NextResponse.json({ ok: false, error: "Unable to read Gmail messages." }, { status: listResponse.status });
    const list = listSchema.parse(await listResponse.json());
    const messages = await Promise.all(list.messages.slice(0, 25).map(async (item) => {
      const detailUrl = new URL("https://www.googleapis.com/gmail/v1/users/me/messages/" + encodeURIComponent(item.id));
      detailUrl.searchParams.set("format", "metadata");
      detailUrl.searchParams.append("metadataHeaders", "From");
      detailUrl.searchParams.append("metadataHeaders", "Subject");
      detailUrl.searchParams.append("metadataHeaders", "Date");
      const response = await googleApiFetch(user.id, detailUrl.toString());
      if (!response.ok) return null;
      const detail = messageSchema.parse(await response.json());
      const headers = Object.fromEntries((detail.payload?.headers ?? []).map((header) => [header.name.toLowerCase(), header.value]));
      const subject = headers.subject ?? "(No subject)";
      const from = headers.from ?? "Unknown sender";
      const searchable = (subject + " " + from + " " + (detail.snippet ?? "")).toLowerCase();
      const category = /interview|schedule|availability|calendar/.test(searchable)
        ? "INTERVIEW"
        : /application|applied|thank you for applying|received your/.test(searchable)
          ? "APPLICATION"
          : "OTHER";
      return {
        id: detail.id,
        threadId: detail.threadId,
        from,
        subject,
        date: headers.date ?? (detail.internalDate ? new Date(Number(detail.internalDate)).toISOString() : null),
        snippet: (detail.snippet ?? "").slice(0, 300),
        category,
      };
    }));
    return NextResponse.json({ ok: true, messages: messages.filter(Boolean) });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Gmail integration failed." }, { status: 502 });
  }
}
