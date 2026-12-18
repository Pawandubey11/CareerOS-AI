import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { normalizeResumeTheme, parseResumeLines } from "@/lib/resume/themes";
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
  if (format !== "pdf" && format !== "docx") return NextResponse.json({ ok: false, error: "Choose pdf or docx format." }, { status: 400 });
  const { id } = await context.params;
  const document = await prisma.careerDocument.findFirst({ where: { id, userId: user.id, storageKey: null },
    select: { title: true, contentText: true } });
  if (!document) return NextResponse.json({ ok: false, error: "Text draft not found." }, { status: 404 });
  const safeName = document.title.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 100) || "career-document";
  const text = (document.contentText || "").slice(0, 100000);
  try {
    if (format === "docx") {
      const font = theme === "classic" ? "Times New Roman" : theme === "compact" ? "Arial" : "Aptos";
      const accent = theme === "modern" ? "5B3FD6" : theme === "compact" ? "0F766E" : "222222";
      const paragraphs = parseResumeLines(text).map((line) => {
        if (line.kind === "title") return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: line.text, bold: true, font, size: theme === "compact" ? 36 : 48, color: accent })] });
        if (line.kind === "section") return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: line.text, bold: true, font, size: theme === "compact" ? 22 : 24, color: accent })] });
        return new Paragraph({ children: [new TextRun({ text: line.text, font, size: theme === "compact" ? 19 : 21, color: "222222" })] });
      });
      const file = await Packer.toBuffer(new Document({ sections: [{ children: paragraphs }] }));
      return new Response(new Uint8Array(file), { headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`, "Cache-Control": "private, no-store",
      } });
    }
    const compact = theme === "compact";
    const classic = theme === "classic";
    const accent = theme === "modern" ? "#5B3FD6" : compact ? "#0F766E" : "#222222";
    const pdf = new PDFDocument({ size: "A4", margin: compact ? 38 : 56, compress: true });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
      pdf.on("data", chunk => chunks.push(Buffer.from(chunk)));
      pdf.on("end", () => resolve(Buffer.concat(chunks)));
      pdf.on("error", reject);
    });
    const lines = parseResumeLines(text);
    pdf.font(classic ? "Times-Roman" : "Helvetica");
    for (const line of lines) {
      if (!line.text) { pdf.moveDown(0.45); continue; }
      if (line.kind === "title") {
        pdf.fillColor(accent).font(classic ? "Times-Bold" : "Helvetica-Bold").fontSize(compact ? 19 : 23).text(line.text, { paragraphGap: 4 });
      } else if (line.kind === "section") {
        pdf.moveDown(0.45).fillColor(accent).font(classic ? "Times-Bold" : "Helvetica-Bold").fontSize(compact ? 9 : 10).text(line.text, { paragraphGap: 3 });
        pdf.moveTo(pdf.x, pdf.y + 2).lineTo(pdf.page.width - pdf.page.margins.right, pdf.y + 2).strokeColor(accent).lineWidth(0.5).stroke();
        pdf.moveDown(0.25);
      } else {
        pdf.fillColor("#222222").font(classic ? "Times-Roman" : "Helvetica").fontSize(compact ? 8.5 : 9.5).text(line.text, { width: 480, lineGap: compact ? 1 : 2 });
      }
    }
    pdf.end();
    const file = await finished;
    return new Response(new Uint8Array(file), { headers: {
      "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
      "Cache-Control": "private, no-store",
    } });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to generate document export." }, { status: 500 });
  }
}