import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  it("hashes and verifies a password without storing plaintext", async () => {
    const password = "correct-horse-battery-staple";
    const encoded = await hashPassword(password);
    expect(encoded).not.toContain(password);
    expect(await verifyPassword(password, encoded)).toBe(true);
    expect(await verifyPassword("incorrect-password", encoded)).toBe(false);
  });

  it("rejects passwords outside the supported length", async () => {
    await expect(hashPassword("short")).rejects.toThrow();
  });

  it("rejects malformed hashes", async () => {
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });
});
