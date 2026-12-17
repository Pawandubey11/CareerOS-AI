import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { prisma } from "@/lib/prisma";

export function authRateKey(scope: string, identifier: string): string {
  return createHash("sha256").update(`${scope}:${identifier.trim().toLowerCase()}`).digest("hex");
}

/**
 * Only trusts a single IP address supplied through an explicitly configured
 * reverse-proxy header. The proxy must overwrite, not append to, this header.
 * Never configure this to an arbitrary client-controlled header.
 */
export function trustedClientIp(request: Request): string | null {
  const headerName = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
  if (!headerName || !/^[a-z0-9-]+$/.test(headerName)) return null;
  const value = request.headers.get(headerName)?.trim();
  if (!value || value.includes(",") || isIP(value) === 0) return null;
  return value;
}

export async function consumeAuthAttempt(key: string, limit = 8, windowSeconds = 15 * 60): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "AuthRateLimit" ("key", "count", "windowStart", "updatedAt")
    VALUES (${key}, 1, NOW(), NOW())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "AuthRateLimit"."windowStart" <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN 1
        ELSE "AuthRateLimit"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "AuthRateLimit"."windowStart" <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN NOW()
        ELSE "AuthRateLimit"."windowStart"
      END,
      "updatedAt" = NOW()
    RETURNING "count"
  `;
  return (rows[0]?.count ?? limit + 1) <= limit;
}
