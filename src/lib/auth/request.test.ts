import { afterEach, describe, expect, it } from "vitest";
import { hasValidRequestOrigin, isJsonRequest } from "./request";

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
      headers: { "content-type": "text/plain" },
    }))).toBe(false);
  });
});
