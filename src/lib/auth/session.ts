import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "careeros_session";
const SESSION_DAYS = 7;

function digest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createUserSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.authSession.create({ data: { tokenHash: digest(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token || token.length > 128) return null;

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: digest(token) },
    select: { user: { select: { id: true, email: true, name: true } }, expiresAt: true },
  });
  if (!session || session.expiresAt <= new Date()) {
    if (session) await prisma.authSession.deleteMany({ where: { tokenHash: digest(token) } });
    return null;
  }
  return session.user;
}

export async function revokeCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token && token.length <= 128) {
    await prisma.authSession.deleteMany({ where: { tokenHash: digest(token) } });
  }
  jar.delete(COOKIE_NAME);
}
