import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { fileTypeFromBuffer } from "file-type";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { isValidDocx } from "@/lib/documents/validate-docx";
import { putPrivateObject } from "@/lib/storage/private-objects";
import { scanForMalware } from "@/lib/documents/malware-scan";
import { extractResumeText } from "@/lib/resume/extract-text";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const declared = request.headers.get("content-length");
  if (!declared || !/^\d+$/.test(declared)) return NextResponse.json({ ok: false, error: "Content-Length is required for bounded uploads." }, { status: 411 });
  if (Number(declared) > MAX_FILE_BYTES + 64 * 1024) {
    return NextResponse.json({ ok: false, error: "Upload exceeds the 5 MB limit." }, { status: 413 });
  }
  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ ok: false, error: "Invalid multipart upload." }, { status: 400 }); }
  const file = form.get("file");
  const titleValue = form.get("title");
  if (!(file instanceof File) || typeof titleValue !== "string") {
    return NextResponse.json({ ok: false, error: "A file and title are required." }, { status: 400 });
  }
  const title = titleValue.trim();
  if (!title || title.length > 180 || file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ ok: false, error: "Provide a title and a non-empty PDF/DOCX file up to 5 MB." }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  let mimeType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const detected = await fileTypeFromBuffer(bytes);
  if (detected?.mime === "application/pdf" && detected.ext === "pdf") {
    mimeType = "application/pdf";
  } else if ((detected?.mime === "application/zip" || detected?.mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") && await isValidDocx(bytes)) {
    mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else {
    return NextResponse.json({ ok: false, error: "Only structurally valid PDF and DOCX files are accepted." }, { status: 415 });
  }
  try { await scanForMalware(bytes); }
  catch { return NextResponse.json({ ok: false, error: "Upload rejected because malware scanning is unavailable or did not pass." }, { status: 503 }); }
  let extractedText: string;
  try { extractedText = await extractResumeText(bytes, mimeType); }
  catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Unable to extract resume text." }, { status: 422 }); }
  const storageKey = `${user.id}/${randomUUID()}`;
  try {
    await putPrivateObject(storageKey, bytes, mimeType);
    const document = await prisma.careerDocument.create({
      data: { userId: user.id, kind: "RESUME", title, storageKey, mimeType, contentText: extractedText },
      select: { id: true, kind: true, title: true, mimeType: true, version: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ ok: true, document, extractedText, extractedCharacters: extractedText.length }, { status: 201 });
  } catch {
    try {
      const { deletePrivateObject } = await import("@/lib/storage/private-objects");
      await deletePrivateObject(storageKey);
    } catch { /* best-effort cleanup; storage lifecycle policy is also required */ }
    return NextResponse.json({ ok: false, error: "Upload storage is unavailable or not configured." }, { status: 503 });
  }
}