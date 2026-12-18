import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { normalizeResumeTheme, parseResumeLines, resumeThemeTokens } from "@/lib/resume/themes";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  const theme = normalizeResumeTheme(params.get("theme"));
  const tokens = resumeThemeTokens[theme];
  if (format !== "pdf" && format !== "docx") return NextResponse.json({ ok: false, error: "Choose pdf or docx format." }, { status: 400 });
  const { id } = await context.params;
  const document = await prisma.careerDocument.findFirst({
    where: { id, userId: user.id, storageKey: null },
    select: { title: true, contentText: true },
  });
  if (!document) return NextResponse.json({ ok: false, error: "Text draft not found." }, { status: 404 });
  const safeName = document.title.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 100) || "career-document";
  const text = (document.contentText || "").slice(0, 100000);
  try {
    if (format === "docx") {
      const font = tokens.font === "serif" ? "Times New Roman" : theme === "minimal" ? "Arial" : "Aptos";
      const paragraphs = parseResumeLines(text).map((line) => {
        if (line.kind === "title") return new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { after: tokens.compact ? 100 : 180 },
          children: [new TextRun({ text: line.text, bold: true, font, size: tokens.titleSize * 2, color: tokens.accent })],
        });
        if (line.kind === "section") return new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: tokens.compact ? 140 : 240, after: 90 },
          children: [new TextRun({ text: line.text, bold: true, font, size: tokens.compact ? 19 : 22, color: tokens.accent })],
        });
        return new Paragraph({
          spacing: { after: tokens.compact ? 35 : 80 },
          children: [new TextRun({ text: line.text, font, size: tokens.compact ? 18 : 20, color: "222222" })],
        });
      });
      const file = await Packer.toBuffer(new Document({ sections: [{ children: paragraphs }] }));
      return new Response(new Uint8Array(file), { headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`,
        "Cache-Control": "private, no-store",
      } });
    }

    const pdf = new PDFDocument({ size: "A4", margin: tokens.compact ? 38 : 56, compress: true });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
      pdf.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      pdf.on("end", () => resolve(Buffer.concat(chunks)));
      pdf.on("error", reject);
    });
    const font = tokens.font === "serif" ? "Times-Roman" : "Helvetica";
    const boldFont = tokens.font === "serif" ? "Times-Bold" : "Helvetica-Bold";
    for (const line of parseResumeLines(text)) {
      if (!line.text) { pdf.moveDown(tokens.compact ? 0.25 : 0.45); continue; }
      if (line.kind === "title") {
        pdf.fillColor("#" + tokens.accent).font(boldFont).fontSize(tokens.titleSize).text(line.text, { paragraphGap: 4 });
      } else if (line.kind === "section") {
        pdf.moveDown(tokens.compact ? 0.25 : 0.45)
          .fillColor("#" + tokens.accent).font(boldFont).fontSize(tokens.compact ? 9 : 10)
          .text(line.text, { paragraphGap: 3 });
        if (theme !== "minimal") {
          pdf.moveTo(pdf.x, pdf.y + 2).lineTo(pdf.page.width - pdf.page.margins.right, pdf.y + 2)
            .strokeColor("#" + tokens.accent).lineWidth(theme === "creative" ? 1.2 : 0.5).stroke();
        }
        pdf.moveDown(0.25);
      } else {
        pdf.fillColor("#222222").font(font).fontSize(tokens.bodySize)
          .text(line.text, { width: 480, lineGap: tokens.compact ? 1 : 2 });
      }
    }
    pdf.end();
    const file = await finished;
    return new Response(new Uint8Array(file), { headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
      "Cache-Control": "private, no-store",
    } });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to generate document export." }, { status: 500 });
  }
}
