import { describe, expect, it } from "vitest";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph } from "docx";
import { extractResumeText } from "./extract-text";

async function makePdf(text: string): Promise<Buffer> {
  const pdf = new PDFDocument();
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
  });
  pdf.text(text);
  pdf.end();
  return done;
}

describe("resume text extraction", () => {
  it("extracts selectable text from PDF files", async () => {
    const buffer = await makePdf("Asha Sharma\nasha@example.com\nSKILLS\nTypeScript React JavaScript Next.js PostgreSQL. Built and maintained several accessible frontend projects and collaborated with student teams.");
    const text = await extractResumeText(buffer, "application/pdf");
    expect(text).toContain("Asha Sharma");
    expect(text).toContain("TypeScript");
  });

  it("extracts paragraphs from DOCX files", async () => {
    const buffer = await Packer.toBuffer(new Document({
      sections: [{ children: [new Paragraph("Ravi Kumar"), new Paragraph("ravi@example.com"), new Paragraph("Education: B.Tech Computer Science"), new Paragraph("Skills: TypeScript, React, Node.js, SQL and cloud development."), new Paragraph("Projects: Created and maintained a student portal with accessible user interfaces and a REST API.")] }],
    }));
    const text = await extractResumeText(Buffer.from(buffer), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(text).toContain("Ravi Kumar");
    expect(text).toContain("B.Tech Computer Science");
  });

  it("rejects files with no usable text and explains the OCR limitation", async () => {
    const buffer = await makePdf("");
    await expect(extractResumeText(buffer, "application/pdf")).rejects.toThrow(/scanned\/image-only PDF/);
  });
});
