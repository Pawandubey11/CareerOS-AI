import { afterEach, describe, expect, it } from "vitest";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "./request";

afterEach(() => {
  delete process.env.APP_ORIGIN;
});

describe("request origin validation", () => {
  it("accepts an explicit same-origin request", () => {
    const request = new Request("https://careeros.example/api/profile", {
      method: "PATCH",
      headers: { origin: "https://careeros.example" },
    });
    expect(hasValidRequestOrigin(request)).toBe(true);
  });

  it("rejects requests without an Origin header", () => {
    const request = new Request("https://careeros.example/api/profile", { method: "PATCH" });
    expect(hasValidRequestOrigin(request)).toBe(false);
  });

  it("rejects cross-origin and malformed Origin headers", () => {
    const foreign = new Request("https://careeros.example/api/profile", {
      method: "PATCH",
      headers: { origin: "https://attacker.example" },
    });
    const malformed = new Request("https://careeros.example/api/profile", {
      method: "PATCH",
      headers: { origin: "not a url" },
    });
    expect(hasValidRequestOrigin(foreign)).toBe(false);
    expect(hasValidRequestOrigin(malformed)).toBe(false);
  });

  it("uses configured public origin behind a reverse proxy", () => {
    process.env.APP_ORIGIN = "https://app.example";
    const request = new Request("http://internal:3000/api/profile", {
      method: "PATCH",
      headers: { origin: "https://app.example" },
    });
    expect(hasValidRequestOrigin(request)).toBe(true);
  });
});

describe("JSON request validation", () => {
  it("accepts application/json and rejects missing or other content types", () => {
    expect(isJsonRequest(new Request("https://careeros.example", {
      headers: { "content-type": "application/json; charset=utf-8" },
    }))).toBe(true);
    expect(isJsonRequest(new Request("https://careeros.example"))).toBe(false);
    expect(isJsonRequest(new Request("https://careeros.example", {
      headers: { "content-type": "application/jsonp" },
    }))).toBe(false);
  });
});

describe("bounded JSON body parsing", () => {
  it("parses valid JSON when Content-Length is absent", async () => {
    const request = new Request("https://careeros.example/api/test", {
      method: "POST",
      body: JSON.stringify({ ok: true }),
      headers: { "content-type": "application/json" },
    });
    await expect(readJsonBody(request, 100)).resolves.toEqual({
      ok: true,
      value: { ok: true },
    });
  });

  it("rejects oversized bodies even without Content-Length", async () => {
    const request = new Request("https://careeros.example/api/test", {
      method: "POST",
      body: JSON.stringify({ message: "x".repeat(200) }),
    });
    await expect(readJsonBody(request, 32)).resolves.toEqual({
      ok: false,
      status: 413,
      error: "Request body is too large.",
    });
  });

  it("rejects invalid JSON and declared oversized bodies", async () => {
    const invalid = new Request("https://careeros.example/api/test", {
      method: "POST",
      body: "{",
    });
    const oversized = new Request("https://careeros.example/api/test", {
      method: "POST",
      body: "{}",
      headers: { "content-length": "999" },
    });
    const invalidResult = await readJsonBody(invalid, 100);
    const oversizedResult = await readJsonBody(oversized, 10);
    expect(invalidResult.ok).toBe(false);
    expect(oversizedResult.ok).toBe(false);
    if (!invalidResult.ok) expect(invalidResult.status).toBe(400);
    if (!oversizedResult.ok) expect(oversizedResult.status).toBe(413);
  });
});
