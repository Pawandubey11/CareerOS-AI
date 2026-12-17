import { afterEach, describe, expect, it } from "vitest";
import { trustedClientIp } from "./rate-limit";

afterEach(() => {
  delete process.env.TRUSTED_CLIENT_IP_HEADER;
});

describe("trusted client IP extraction", () => {
  it("does not infer an IP from arbitrary forwarding headers", () => {
    const request = new Request("https://careeros.example/login", {
      headers: { "x-forwarded-for": "203.0.113.10" },
    });
    expect(trustedClientIp(request)).toBeNull();
  });

  it("accepts a single IP only from the configured trusted proxy header", () => {
    process.env.TRUSTED_CLIENT_IP_HEADER = "x-careeros-client-ip";
    const request = new Request("https://careeros.example/login", {
      headers: { "x-careeros-client-ip": "203.0.113.10" },
    });
    expect(trustedClientIp(request)).toBe("203.0.113.10");
  });

  it("rejects comma-separated, malformed and missing proxy values", () => {
    process.env.TRUSTED_CLIENT_IP_HEADER = "x-careeros-client-ip";
    const multiple = new Request("https://careeros.example/login", {
      headers: { "x-careeros-client-ip": "203.0.113.10, 198.51.100.20" },
    });
    const malformed = new Request("https://careeros.example/login", {
      headers: { "x-careeros-client-ip": "not-an-ip" },
    });
    const missing = new Request("https://careeros.example/login");
    expect(trustedClientIp(multiple)).toBeNull();
    expect(trustedClientIp(malformed)).toBeNull();
    expect(trustedClientIp(missing)).toBeNull();
  });
});
