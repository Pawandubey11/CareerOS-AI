import { describe, expect, it } from "vitest";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { isValidDocx } from "./validate-docx";

describe("DOCX validation", () => {
  it("accepts a generated DOCX package", async () => {
    const file = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("Resume")] })] }] }));
    expect(await isValidDocx(Buffer.from(file))).toBe(true);
  });
  it("rejects non-ZIP data", async () => {
    expect(await isValidDocx(Buffer.from("not a document"))).toBe(false);
  });
});