import { NextResponse } from "next/server";
import { revokeCurrentSession } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest } from "@/lib/auth/request";

export async function POST(request: Request) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  if (!isJsonRequest(request)) return NextResponse.json({ ok: false, error: "JSON request required." }, { status: 415 });
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
