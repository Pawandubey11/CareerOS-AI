import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { discoveryBatchSchema } from "@/lib/jobs/discovery-batch";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const sources = await prisma.jobSourceSubscription.findMany({
    where: { userId: user.id },
    orderBy: [{ provider: "asc" }, { board: "asc" }],
  });
  return NextResponse.json({ ok: true, sources });
}

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const body = await readJsonBody(request, 8192);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = discoveryBatchSchema.parse(body.value);
    const saved = await prisma.$transaction(async (tx) => {
      await tx.jobSourceSubscription.updateMany({ where: { userId: user.id }, data: { enabled: false } });
      const rows = [];
      for (const source of input.sources) {
        rows.push(await tx.jobSourceSubscription.upsert({
          where: {
            userId_provider_board: {
              userId: user.id,
              provider: source.provider,
              board: source.board ?? "",
            },
          },
          create: { userId: user.id, provider: source.provider, board: source.board ?? "", enabled: true },
          update: { enabled: true },
        }));
      }
      return rows;
    });
    return NextResponse.json({ ok: true, saved: saved.length, sources: saved });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to save job sources." }, { status: 400 });
  }
}
