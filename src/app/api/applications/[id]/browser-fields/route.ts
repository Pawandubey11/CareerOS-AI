import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { suggestBrowserFields } from "@/lib/browser-assist/profile-mapping";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

function valueText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object" && value !== null && "text" in value && typeof value.text === "string") return value.text;
  return "";
}

/** Return suggested field mappings only to the owner of the application. */
export async function GET(_request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const application = await prisma.application.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!application) return NextResponse.json({ ok: false, error: "Application not found." }, { status: 404 });
  const facts = await prisma.candidateFact.findMany({
    where: { userId: user.id, verified: true },
    select: { id: true, category: true, value: true },
    take: 200,
  });
  const fields = suggestBrowserFields(facts.map((fact) => ({
    id: fact.id,
    category: fact.category,
    value: valueText(fact.value),
  })));
  return NextResponse.json({
    ok: true,
    fields,
    mapping: fields.map(({ label, value }) => ({ label, value })),
    note: "Suggestions use verified facts only. Review every value and employer field label before copying to your local browser mapping file.",
  });
}
