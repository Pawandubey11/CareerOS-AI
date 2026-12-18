import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptOAuthToken, encryptOAuthToken } from "./google";

describe("Google OAuth token encryption", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("encrypts tokens with authenticated encryption and round-trips", () => {
    vi.stubEnv("OAUTH_TOKEN_ENCRYPTION_KEY", "a".repeat(64));
    const encrypted = encryptOAuthToken("test-access-token");
    expect(encrypted).not.toContain("test-access-token");
    expect(decryptOAuthToken(encrypted)).toBe("test-access-token");
  });

  it("rejects tokens encrypted with a different key", () => {
    vi.stubEnv("OAUTH_TOKEN_ENCRYPTION_KEY", "a".repeat(64));
    const encrypted = encryptOAuthToken("refresh-token");
    vi.stubEnv("OAUTH_TOKEN_ENCRYPTION_KEY", "b".repeat(64));
    expect(() => decryptOAuthToken(encrypted)).toThrow();
  });

  it("requires a 32-byte hexadecimal key", () => {
    vi.stubEnv("OAUTH_TOKEN_ENCRYPTION_KEY", "not-a-key");
    expect(() => encryptOAuthToken("token")).toThrow(/32-byte hex key/);
  });
});
