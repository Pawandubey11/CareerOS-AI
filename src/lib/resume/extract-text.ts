import yauzl from "yauzl";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// In Vercel Node functions PDF.js cannot infer the worker URL from the bundled route path.
// Resolve the installed worker explicitly so its dynamic import never targets /api/.../pdf.worker.mjs.
GlobalWorkerOptions.workerSrc = pathToFileURL(
  join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"),
).href;

const MAX_EXTRACTED_CHARS = 100_000;

function decodeXml(value: string) {
  return value
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function extractDocx(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true, validateEntrySizes: true }, (error, zip) => {
      if (error || !zip) return reject(error ?? new Error("Invalid DOCX archive."));
      let settled = false;
      const finish = (err?: Error, text = "") => {
        if (settled) return;
        settled = true;
        zip.close();
        if (err) reject(err); else resolve(text);
      };
      zip.on("error", (err) => finish(err));
      zip.on("entry", (entry) => {
        if (entry.fileName !== "word/document.xml") { zip.readEntry(); return; }
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError || !stream) return finish(streamError ?? new Error("Unable to read DOCX document."));
          const chunks: Buffer[] = [];
          let size = 0;
          stream.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > 5 * 1024 * 1024) { stream.destroy(new Error("DOCX document XML is too large.")); return; }
            chunks.push(Buffer.from(chunk));
          });
          stream.on("error", (err) => finish(err));
          stream.on("end", () => finish(undefined, decodeXml(Buffer.concat(chunks).toString("utf8")).slice(0, MAX_EXTRACTED_CHARS)));
        });
      });
      zip.on("end", () => { if (!settled) finish(new Error("DOCX document.xml is missing.")); });
      zip.readEntry();
    });
  });
}

async function extractPdf(buffer: Buffer): Promise<string> {
  const pdf = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: true, isEvalSupported: false, disableFontFace: true }).promise;
  try {
    const pages: string[] = [];
    if (pdf.numPages > 100) throw new Error("This PDF has more than 100 pages. Upload a shorter resume file.");
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines = content.items.map((item) => "str" in item ? item.str : "").filter(Boolean);
      pages.push(lines.join(" "));
      if (pages.join("\n").length > MAX_EXTRACTED_CHARS) break;
    }
    return pages.join("\n").slice(0, MAX_EXTRACTED_CHARS).trim();
  } finally {
    await pdf.destroy();
  }
}

/** Extracts selectable text only. Scanned/image-only PDFs require OCR and are rejected with an actionable message. */
export async function extractResumeText(buffer: Buffer, mimeType: string): Promise<string> {
  const text = mimeType === "application/pdf"
    ? await extractPdf(buffer)
    : await extractDocx(buffer);
  const normalized = text.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (normalized.length < 80) {
    throw new Error("We could not find enough selectable text. This may be a scanned/image-only PDF; upload a text-based PDF or DOCX. OCR is not available yet.");
  }
  return normalized.slice(0, MAX_EXTRACTED_CHARS);
}
