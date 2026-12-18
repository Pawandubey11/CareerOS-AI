import { describe, expect, it } from "vitest";
import { encodeGmailDraft, gmailDraftSchema } from "./gmail-draft";

describe("Gmail draft encoding", () => {
  it("encodes a plain-text message as base64url MIME", () => {
    const raw = encodeGmailDraft({ to: "recruiter@example.com", subject: "Interview availability", body: "Hello\nThank you." });
    const decoded = Buffer.from(raw, "base64url").toString("utf8");
    expect(decoded).toContain("To: recruiter@example.com");
    expect(decoded).toContain("Subject: Interview availability");
    expect(decoded).toContain("Hello\r\nThank you.");
  });
  it("rejects header injection and invalid recipients", () => {
    expect(() => gmailDraftSchema.parse({ to: "x@example.com", subject: "Hello\r\nBcc: bad@example.com", body: "Hi" })).toThrow();
    expect(() => encodeGmailDraft({ to: "not-an-email", subject: "Hello", body: "Hi" })).toThrow();
  });
});
