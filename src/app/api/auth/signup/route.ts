import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { issueAuthToken } from "@/lib/auth/tokens";
import { isAuthEmailConfigured, sendVerificationEmail } from "@/lib/auth/email";
import { authRateKey, consumeAuthAttempt, trustedClientIp } from "@/lib/auth/rate-limit";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(256),
  name: z.string().trim().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });

  const body = await readJsonBody(request, 8192);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try {
    const input = schema.parse(body.value);
    const email = input.email.toLowerCase();
    const allowed = await consumeAuthAttempt(authRateKey("signup", email), 5, 60 * 60);
    if (!allowed) return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
    const clientIp = trustedClientIp(request);
    if (clientIp && !(await consumeAuthAttempt(authRateKey("signup-ip", clientIp), 20, 60 * 60))) return NextResponse.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });
    const verificationRequired = process.env.REQUIRE_EMAIL_VERIFICATION === "true";
    if (verificationRequired && !isAuthEmailConfigured()) return NextResponse.json({ ok: false, error: "Email verification is required but SMTP delivery is not configured." }, { status: 503 });
    const passwordHash = await hashPassword(input.password);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { email, name: input.name, passwordHash } });
      const workspace = await tx.workspace.create({ data: { name: input.name ? `${input.name}'s workspace` : "My workspace" } });
      await tx.workspaceMember.create({ data: { userId: created.id, workspaceId: workspace.id, role: "OWNER" } });
      return created;
    });
    if (verificationRequired) {
      const token = await issueAuthToken(user.id, "EMAIL_VERIFICATION", 30);
      await sendVerificationEmail(user.email, token);
      return NextResponse.json({ ok: true, verificationRequired: true, message: "Check your email to verify your account before signing in." }, { status: 201 });
    }
    await createUserSession(user.id);
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name }, verificationRequired: false }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid signup details.", issues: error.issues }, { status: 400 });
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ ok: false, error: "Unable to create account with these details." }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: "Unable to create account." }, { status: 500 });
  }
}
