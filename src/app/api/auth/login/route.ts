import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { authRateKey, consumeAuthAttempt, trustedClientIp } from "@/lib/auth/rate-limit";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });

  const body = await readJsonBody(request, 8192);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = schema.parse(body.value);
    const email = input.email.toLowerCase();
    const allowed = await consumeAuthAttempt(authRateKey("login", email), 8, 15 * 60);
    if (!allowed) return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
    const clientIp = trustedClientIp(request);
    if (clientIp && !(await consumeAuthAttempt(authRateKey("login-ip", clientIp), 30, 15 * 60))) return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, name: true, passwordHash: true, emailVerifiedAt: true } });
    const valid = user?.passwordHash ? await verifyPassword(input.password, user.passwordHash) : false;
    if (!user || !valid) return NextResponse.json({ ok: false, error: "Email or password is incorrect." }, { status: 401 });
    if (process.env.REQUIRE_EMAIL_VERIFICATION === "true" && !user.emailVerifiedAt) return NextResponse.json({ ok: false, error: "Verify your email address before signing in." }, { status: 403 });
    await createUserSession(user.id);
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid login details." }, { status: 400 });
    return NextResponse.json({ ok: false, error: "Unable to sign in." }, { status: 500 });
  }
}
