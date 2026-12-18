import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrivateObject } from "@/lib/storage/private-objects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const document = await prisma.careerDocument.findFirst({
    where: { id, userId: user.id },
    select: { title: true, storageKey: true, mimeType: true },
  });
  if (!document?.storageKey || !document.mimeType) {
    return NextResponse.json({ ok: false, error: "Uploaded document not found." }, { status: 404 });
  }
  try {
    const object = await getPrivateObject(document.storageKey);
    if (!object.Body) throw new Error("Object body missing");
    const bytes = await object.Body.transformToByteArray();
    const safeName = document.title.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 100) || "resume";
    const extension = document.mimeType === "application/pdf" ? "pdf" : "docx";
    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename="${safeName}.${extension}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Private document storage is unavailable." }, { status: 503 });
  }
}