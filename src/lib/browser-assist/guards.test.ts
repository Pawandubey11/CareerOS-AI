import { describe, expect, it } from "vitest";
import { isSafeBrowserRequest, parseAllowedHosts, validateEmployerUrl } from "./guards";

describe("browser assist destination guards", () => {
  const allowed = parseAllowedHosts("jobs.example.com, careers.example.org");
  it("accepts only explicitly allowlisted HTTPS employer hosts", () => {
    expect(validateEmployerUrl("https://jobs.example.com/apply", allowed).hostname).toBe("jobs.example.com");
    expect(() => validateEmployerUrl("https://evil.example/apply", allowed)).toThrow(/not in/);
  });
  it("rejects insecure, credentialed and private destinations", () => {
    expect(() => validateEmployerUrl("http://jobs.example.com", allowed)).toThrow();
    expect(() => validateEmployerUrl("https://user:pass@jobs.example.com", allowed)).toThrow();
    expect(() => validateEmployerUrl("https://127.0.0.1", new Set(["127.0.0.1"]))).toThrow(/private/);
    expect(isSafeBrowserRequest("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeBrowserRequest("https://localhost/admin")).toBe(false);
    expect(isSafeBrowserRequest("https://cdn.example.net/app.js", allowed)).toBe(false);
    expect(isSafeBrowserRequest("https://jobs.example.com/app.js", allowed)).toBe(true);
  });
});
