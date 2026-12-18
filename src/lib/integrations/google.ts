import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  expires_in: z.number().positive(),
  scope: z.string().optional(),
  token_type: z.string().optional(),
});

function encryptionKey(): Buffer {
  const raw = process.env.OAUTH_TOKEN_ENCRYPTION_KEY ?? "";
  if (!/^[a-fA-F0-9]{64}$/.test(raw)) throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY must be a 32-byte hex key.");
  return Buffer.from(raw, "hex");
}

export function encryptOAuthToken(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptOAuthToken(value: string): string {
  const [ivPart, tagPart, encryptedPart] = value.split(".");
  if (!ivPart || !tagPart || !encryptedPart) throw new Error("Stored OAuth token is malformed.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedPart, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export async function getGoogleAccessToken(userId: string): Promise<string> {
  const account = await prisma.connectedAccount.findUnique({
    where: { userId_provider: { userId, provider: "GOOGLE" } },
  });
  if (!account) throw new Error("Google account is not connected.");
  if (account.expiresAt && account.expiresAt.getTime() > Date.now() + 60_000) {
    return decryptOAuthToken(account.accessTokenEncrypted);
  }
  if (!account.refreshTokenEncrypted) throw new Error("Google refresh token is missing. Reconnect the account.");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Google OAuth is not configured.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: decryptOAuthToken(account.refreshTokenEncrypted),
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google token refresh failed. Reconnect the account.");
  const token = tokenResponseSchema.omit({ refresh_token: true }).parse(await response.json());
  const expiresAt = new Date(Date.now() + token.expires_in * 1000);
  await prisma.connectedAccount.update({
    where: { id: account.id },
    data: { accessTokenEncrypted: encryptOAuthToken(token.access_token), expiresAt },
  });
  return token.access_token;
}

export async function googleApiFetch(userId: string, url: string, init?: RequestInit): Promise<Response> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "www.googleapis.com") {
    throw new Error("Only Google APIs over HTTPS are allowed.");
  }
  const accessToken = await getGoogleAccessToken(userId);
  return fetch(parsed, {
    ...init,
    headers: { ...(init?.headers ?? {}), authorization: "Bearer " + accessToken },
    signal: init?.signal ?? AbortSignal.timeout(20_000),
    cache: "no-store",
  });
}

export { tokenResponseSchema };
