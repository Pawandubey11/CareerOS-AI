import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const format = new URL(request.url).searchParams.get("format");
  if (format !== "pdf" && format !== "docx") return NextResponse.json({ ok: false, error: "Choose pdf or docx format." }, { status: 400 });
  const { id } = await context.params;
  const document = await prisma.careerDocument.findFirst({ where: { id, userId: user.id, storageKey: null },
    select: { title: true, contentText: true } });
  if (!document) return NextResponse.json({ ok: false, error: "Text draft not found." }, { status: 404 });
  const safeName = document.title.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 100) || "career-document";
  const text = (document.contentText || "").slice(0, 100000);
  try {
    if (format === "docx") {
      const paragraphs = text.split(/\\r?\\n/).map(line => new Paragraph({ children: [new TextRun({ text: line })] }));
      const file = await Packer.toBuffer(new Document({ sections: [{ children: paragraphs }] }));
      return new Response(new Uint8Array(file), { headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`, "Cache-Control": "private, no-store",
      } });
    }
    const pdf = new PDFDocument({ size: "A4", margin: 56, compress: true });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
      pdf.on("data", chunk => chunks.push(Buffer.from(chunk)));
      pdf.on("end", () => resolve(Buffer.concat(chunks)));
      pdf.on("error", reject);
    });
    pdf.font("Helvetica").fontSize(18).text(document.title, { continued: false });
    pdf.moveDown().fontSize(10).text(text, { width: 480, lineGap: 3 });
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