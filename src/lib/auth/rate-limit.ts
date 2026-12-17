import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

export function authRateKey(scope: string, identifier: string): string {
  return createHash("sha256").update(`${scope}:${identifier.trim().toLowerCase()}`).digest("hex");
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
