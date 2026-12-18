import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { encryptOAuthToken, tokenResponseSchema } from "@/lib/integrations/google";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const runtime = "nodejs";

const profileSchema = z.object({ email: z.string().email() });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = await cookies();
  const savedState = jar.get("careeros_google_oauth_state")?.value ?? "";
  const verifier = jar.get("careeros_google_oauth_verifier")?.value ?? "";
  const state = url.searchParams.get("state") ?? "";
  const clearState = () => {
    jar.delete("careeros_google_oauth_state");
    jar.delete("careeros_google_oauth_verifier");
  };
  if (!savedState || !state || !verifier) {
    clearState();
    return NextResponse.json({ ok: false, error: "OAuth state is missing. Start the connection again." }, { status: 400 });
  }
  const left = Buffer.from(savedState);
  const right = Buffer.from(state);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    clearState();
    return NextResponse.json({ ok: false, error: "OAuth state validation failed." }, { status: 400 });
  }
  clearState();

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Session expired. Sign in and connect Google again." }, { status: 401 });
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.json({ ok: false, error: "Google authorization was not completed." }, { status: 400 });

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const appOrigin = process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/integrations/google/callback", appOrigin).toString();
    if (!clientId || !clientSecret) throw new Error("Google OAuth is not configured.");
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!tokenResponse.ok) throw new Error("Google token exchange failed.");
    const token = tokenResponseSchema.parse(await tokenResponse.json());
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { authorization: "Bearer " + token.access_token },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!profileResponse.ok) throw new Error("Unable to read Google account identity.");
    const profile = profileSchema.parse(await profileResponse.json());
    const existing = await prisma.connectedAccount.findUnique({
      where: { userId_provider: { userId: user.id, provider: "GOOGLE" } },
      select: { refreshTokenEncrypted: true },
    });
    const refreshTokenEncrypted = token.refresh_token
      ? encryptOAuthToken(token.refresh_token)
      : existing?.refreshTokenEncrypted ?? null;

    await prisma.connectedAccount.upsert({
      where: { userId_provider: { userId: user.id, provider: "GOOGLE" } },
      create: {
        userId: user.id,
        provider: "GOOGLE",
        accountEmail: profile.email,
        accessTokenEncrypted: encryptOAuthToken(token.access_token),
        refreshTokenEncrypted,
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        scope: token.scope ?? "",
      },
      update: {
        accountEmail: profile.email,
        accessTokenEncrypted: encryptOAuthToken(token.access_token),
        refreshTokenEncrypted,
        expiresAt: new Date(Date.now() + token.expires_in * 1000),
        scope: token.scope ?? "",
      },
    });
    const appOrigin = process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    return NextResponse.redirect(new URL("/integrations?google=connected", appOrigin));
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Google connection failed." }, { status: 502 });
  }
}
