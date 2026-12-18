import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  await prisma.connectedAccount.deleteMany({ where: { userId: user.id, provider: "GOOGLE" } });
  return NextResponse.json({ ok: true });
}
