import { z } from "zod";

export const gmailDraftSchema = z.object({
  to: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(200).refine((value) => !/[\r\n]/.test(value), "Subject cannot contain line breaks."),
  body: z.string().min(1).max(12000),
}).strict();

/** Encode a plain-text MIME draft for Gmail. This creates a draft only; it never sends. */
export function encodeGmailDraft(input: unknown): string {
  const draft = gmailDraftSchema.parse(input);
  const mime = [
    "To: " + draft.to,
    "Subject: " + draft.subject,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    draft.body.replace(/\r?\n/g, "\r\n"),
  ].join("\r\n");
  return Buffer.from(mime, "utf8").toString("base64url");
}
