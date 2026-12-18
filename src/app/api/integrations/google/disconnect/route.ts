import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { decryptOAuthToken, getGoogleAccessToken } from "@/lib/integrations/google";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const account = await prisma.connectedAccount.findUnique({
    where: { userId_provider: { userId: user.id, provider: "GOOGLE" } },
  });
  if (account) {
    try {
      const token = await getGoogleAccessToken(user.id);
      await fetch("https://oauth2.googleapis.com/revoke", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token }),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch {
      // Local credentials are still deleted if Google's revocation endpoint is unavailable.
    }
    await prisma.connectedAccount.deleteMany({ where: { userId: user.id, provider: "GOOGLE" } });
  }
  return NextResponse.json({ ok: true });
}
